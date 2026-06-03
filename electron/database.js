import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let db = null;

/**
 * Initialize the SQLite database.
 * Reads schema.sql and applies it on first launch.
 * @param {string} userDataPath - Electron app.getPath('userData')
 */
export function initDatabase(userDataPath) {
  const dbPath = path.join(userDataPath, 'database.db');
  db = new Database(dbPath);

  // Phase 3: Fix duplicate reminder templates and add UNIQUE constraint
  try {
    const tableExists = db.prepare("SELECT count(*) as c FROM sqlite_master WHERE type='table' AND name='reminder_templates'").get().c;
    if (tableExists) {
      // Create new table with UNIQUE constraint
      db.exec(`
        CREATE TABLE IF NOT EXISTS reminder_templates_new (
          id            INTEGER PRIMARY KEY AUTOINCREMENT,
          name          TEXT    NOT NULL UNIQUE,
          type          TEXT    NOT NULL DEFAULT 'whatsapp',
          template_text TEXT    NOT NULL,
          is_active     INTEGER DEFAULT 1
        );
        -- Insert unique rows (keeping lowest ID)
        INSERT OR IGNORE INTO reminder_templates_new (id, name, type, template_text, is_active)
        SELECT id, name, type, template_text, is_active FROM reminder_templates
        WHERE id IN (SELECT MIN(id) FROM reminder_templates GROUP BY name);
        
        DROP TABLE reminder_templates;
        ALTER TABLE reminder_templates_new RENAME TO reminder_templates;
      `);
    }
  } catch(e) { console.error("Reminder migration error:", e); }

  // Apply schema (CREATE IF NOT EXISTS + seed data, idempotent)
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schema = fs.readFileSync(schemaPath, 'utf8');
  db.exec(schema);

  // ID Card & Profile Migrations
  try { db.exec("ALTER TABLE school_settings ADD COLUMN id_card_settings TEXT DEFAULT '{}'"); } catch(e){}
  try { db.exec("ALTER TABLE students ADD COLUMN blood_group TEXT DEFAULT ''"); } catch(e){}
  try { db.exec("ALTER TABLE students ADD COLUMN secondary_contact TEXT DEFAULT ''"); } catch(e){}

  // Simple migrations for existing DBs
  try { db.exec("ALTER TABLE school_settings ADD COLUMN admission_prefix TEXT DEFAULT 'ADM'"); } catch(e){}
  try { db.exec("ALTER TABLE school_settings ADD COLUMN admission_year_format TEXT DEFAULT 'YYYY'"); } catch(e){}
  try { db.exec("ALTER TABLE school_settings ADD COLUMN admission_padding INTEGER DEFAULT 4"); } catch(e){}
  try { db.exec("ALTER TABLE school_settings ADD COLUMN last_admission_number INTEGER DEFAULT 0"); } catch(e){}
  try { db.exec("ALTER TABLE school_settings ADD COLUMN receipt_watermark_settings TEXT DEFAULT '{}'"); } catch(e){}

  // Phase 2 Migrations: Student Installments
  db.exec(`
    CREATE TABLE IF NOT EXISTS student_installments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      fee_category_id INTEGER REFERENCES fee_categories(id) ON DELETE SET NULL,
      academic_year TEXT NOT NULL,
      term_name TEXT NOT NULL,
      gross_amount REAL NOT NULL DEFAULT 0,
      concession_amount REAL NOT NULL DEFAULT 0,
      net_amount REAL NOT NULL DEFAULT 0,
      paid_amount REAL NOT NULL DEFAULT 0,
      balance_due REAL NOT NULL DEFAULT 0,
      due_date TEXT NOT NULL DEFAULT '',
      status TEXT DEFAULT 'pending',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_stud_inst_student ON student_installments(student_id);
    CREATE INDEX IF NOT EXISTS idx_stud_inst_year ON student_installments(academic_year);
    CREATE INDEX IF NOT EXISTS idx_stud_inst_status ON student_installments(status);
  `);
  
  try { db.exec("ALTER TABLE fee_invoice_items ADD COLUMN student_installment_id INTEGER REFERENCES student_installments(id) ON DELETE SET NULL"); } catch(e){}

  return db;
}

export function getDb() {
  if (!db) throw new Error('Database not initialized. Call initDatabase() first.');
  return db;
}

// ─────────────────────────────────────────────────────────────────────────────
// School Settings
// ─────────────────────────────────────────────────────────────────────────────

export function getSchoolSettings() {
  return getDb().prepare('SELECT * FROM school_settings WHERE id = 1').get();
}

export function updateSchoolSettings(data) {
  const fields = Object.keys(data).map(k => `${k} = @${k}`).join(', ');
  getDb().prepare(
    `UPDATE school_settings SET ${fields}, updated_at = datetime('now') WHERE id = 1`
  ).run(data);
  return getSchoolSettings();
}

// ─────────────────────────────────────────────────────────────────────────────
// Classes & Sections
// ─────────────────────────────────────────────────────────────────────────────

export function getClasses() {
  return getDb().prepare('SELECT * FROM classes ORDER BY sort_order').all();
}

export function addClass(name) {
  const maxOrder = getDb().prepare('SELECT MAX(sort_order) as m FROM classes').get().m || 0;
  const result = getDb().prepare('INSERT INTO classes (name, sort_order) VALUES (?, ?)').run(name, maxOrder + 1);
  return getDb().prepare('SELECT * FROM classes WHERE id = ?').get(result.lastInsertRowid);
}

export function updateClass(id, name) {
  getDb().prepare('UPDATE classes SET name = ? WHERE id = ?').run(name, id);
}

export function deleteClass(id) {
  getDb().prepare('DELETE FROM classes WHERE id = ?').run(id);
}

export function getSections() {
  return getDb().prepare('SELECT * FROM sections ORDER BY sort_order').all();
}

export function addSection(name) {
  const maxOrder = getDb().prepare('SELECT MAX(sort_order) as m FROM sections').get().m || 0;
  const result = getDb().prepare('INSERT INTO sections (name, sort_order) VALUES (?, ?)').run(name, maxOrder + 1);
  return getDb().prepare('SELECT * FROM sections WHERE id = ?').get(result.lastInsertRowid);
}

export function updateSection(id, name) {
  getDb().prepare('UPDATE sections SET name = ? WHERE id = ?').run(name, id);
}

export function deleteSection(id) {
  getDb().prepare('DELETE FROM sections WHERE id = ?').run(id);
}

// ─────────────────────────────────────────────────────────────────────────────
// Students
// ─────────────────────────────────────────────────────────────────────────────

export function getStudents({ search = '', classId = null, sectionId = null, status = 'active', academicYear = null } = {}) {
  let sql = `
    SELECT s.*, c.name as class_name, sec.name as section_name
    FROM students s
    LEFT JOIN classes c ON s.class_id = c.id
    LEFT JOIN sections sec ON s.section_id = sec.id
    WHERE 1=1
  `;
  const params = [];
  if (status) { sql += ' AND s.status = ?'; params.push(status); }
  if (classId) { sql += ' AND s.class_id = ?'; params.push(classId); }
  if (sectionId) { sql += ' AND s.section_id = ?'; params.push(sectionId); }
  if (academicYear) { sql += ' AND s.academic_year = ?'; params.push(academicYear); }
  if (search) {
    sql += ' AND (s.name LIKE ? OR s.admission_number LIKE ? OR s.parent_name LIKE ?)';
    const like = `%${search}%`;
    params.push(like, like, like);
  }
  sql += ' ORDER BY c.sort_order, sec.sort_order, s.name';
  return getDb().prepare(sql).all(...params);
}

export function getStudentById(id) {
  return getDb().prepare(`
    SELECT s.*, c.name as class_name, sec.name as section_name
    FROM students s
    LEFT JOIN classes c ON s.class_id = c.id
    LEFT JOIN sections sec ON s.section_id = sec.id
    WHERE s.id = ?
  `).get(id);
}

export function createStudent(data) {
  const cols = Object.keys(data).join(', ');
  const placeholders = Object.keys(data).map(k => `@${k}`).join(', ');
  const result = getDb().prepare(
    `INSERT INTO students (${cols}) VALUES (${placeholders})`
  ).run(data);
  return getStudentById(result.lastInsertRowid);
}

export function updateStudent(id, data) {
  const fields = Object.keys(data).map(k => `${k} = @${k}`).join(', ');
  getDb().prepare(
    `UPDATE students SET ${fields}, updated_at = datetime('now') WHERE id = @id`
  ).run({ ...data, id });
  return getStudentById(id);
}

export function deleteStudent(id) {
  getDb().prepare('DELETE FROM students WHERE id = ?').run(id);
}

// ─────────────────────────────────────────────────────────────────────────────
// Fee Categories
// ─────────────────────────────────────────────────────────────────────────────

export function getFeeCategories() {
  return getDb().prepare('SELECT * FROM fee_categories WHERE is_active = 1 ORDER BY sort_order').all();
}

export function getAllFeeCategories() {
  return getDb().prepare('SELECT * FROM fee_categories ORDER BY sort_order').all();
}

export function createFeeCategory(data) {
  const maxOrder = getDb().prepare('SELECT MAX(sort_order) as m FROM fee_categories').get().m || 0;
  const sort_order = data.sort_order ?? (maxOrder + 1);
  const description = data.description || '';
  const result = getDb().prepare(
    'INSERT INTO fee_categories (name, description, sort_order) VALUES (?, ?, ?)'
  ).run(data.name, description, sort_order);
  return getDb().prepare('SELECT * FROM fee_categories WHERE id = ?').get(result.lastInsertRowid);
}

export function updateFeeCategory(id, data) {
  const fields = Object.keys(data).map(k => `${k} = @${k}`).join(', ');
  getDb().prepare(`UPDATE fee_categories SET ${fields} WHERE id = @id`).run({ ...data, id });
}

export function deleteFeeCategory(id) {
  getDb().prepare('UPDATE fee_categories SET is_active = 0 WHERE id = ?').run(id);
}

// ─────────────────────────────────────────────────────────────────────────────
// Fee Structures
// ─────────────────────────────────────────────────────────────────────────────

export function getFeeStructures(academicYear) {
  return getDb().prepare(`
    SELECT fs.*, c.name as class_name, fc.name as category_name
    FROM fee_structures fs
    JOIN classes c ON fs.class_id = c.id
    JOIN fee_categories fc ON fs.fee_category_id = fc.id
    WHERE fs.academic_year = ?
    ORDER BY c.sort_order, fc.sort_order
  `).all(academicYear);
}

export function upsertFeeStructure(classId, feeCategoryId, academicYear, amount) {
  getDb().prepare(`
    INSERT INTO fee_structures (class_id, fee_category_id, academic_year, amount)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(class_id, fee_category_id, academic_year)
    DO UPDATE SET amount = excluded.amount, updated_at = datetime('now')
  `).run(classId, feeCategoryId, academicYear, amount);
  return getDb().prepare(
    'SELECT * FROM fee_structures WHERE class_id = ? AND fee_category_id = ? AND academic_year = ?'
  ).get(classId, feeCategoryId, academicYear);
}

export function deleteFeeStructure(id) {
  getDb().prepare('DELETE FROM fee_structures WHERE id = ?').run(id);
}

// ─────────────────────────────────────────────────────────────────────────────
// Installment Plans
// ─────────────────────────────────────────────────────────────────────────────

export function getInstallments(feeStructureId) {
  return getDb().prepare(
    'SELECT * FROM installment_plans WHERE fee_structure_id = ? ORDER BY sort_order'
  ).all(feeStructureId);
}

export function setInstallments(feeStructureId, installments) {
  const db = getDb();
  const tx = db.transaction(() => {
    db.prepare('DELETE FROM installment_plans WHERE fee_structure_id = ?').run(feeStructureId);
    const insert = db.prepare(
      'INSERT INTO installment_plans (fee_structure_id, term_name, amount, due_date, sort_order) VALUES (?, ?, ?, ?, ?)'
    );
    installments.forEach((inst, i) => {
      insert.run(feeStructureId, inst.term_name, inst.amount, inst.due_date, i);
    });
  });
  tx();
}

// ─────────────────────────────────────────────────────────────────────────────
// Student Installments (Phase 2)
// ─────────────────────────────────────────────────────────────────────────────

export function getStudentInstallments(studentId, year) {
  return getDb().prepare(`
    SELECT si.*, fc.name as category_name 
    FROM student_installments si
    LEFT JOIN fee_categories fc ON si.fee_category_id = fc.id
    WHERE si.student_id = ? AND si.academic_year = ?
    ORDER BY si.due_date ASC, fc.sort_order ASC
  `).all(studentId, year);
}

export function generateInstallmentsForClass(classId, year) {
  const db = getDb();
  try {
    const tx = db.transaction(() => {
    // 1. Get all students in the class for the academic year
    const students = db.prepare("SELECT id, concession_amount FROM students WHERE class_id = ? AND academic_year = ? AND status = 'active'").all(classId, year);
    if (students.length === 0) return 0;

    // 2. Get all fee structures and their plans for this class and year
    const structures = db.prepare('SELECT * FROM fee_structures WHERE class_id = ? AND academic_year = ?').all(classId, year);
    if (structures.length === 0) return 0;

    let generatedCount = 0;

    const insertStmt = db.prepare(`
      INSERT INTO student_installments (student_id, fee_category_id, academic_year, term_name, gross_amount, concession_amount, net_amount, balance_due, due_date)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    // 3. For each student, check what's already generated so we don't duplicate
    for (const student of students) {
      const existing = db.prepare('SELECT fee_category_id, term_name FROM student_installments WHERE student_id = ? AND academic_year = ?').all(student.id, year);
      
      for (const struct of structures) {
        const plans = db.prepare('SELECT * FROM installment_plans WHERE fee_structure_id = ?').all(struct.id);
        
        // If no plans, treat as a one-time single term fee
        const terms = plans.length > 0 ? plans : [{ term_name: 'Full Payment', amount: struct.amount, due_date: '' }];

        // Apply student concession proportionally
        const totalGross = terms.reduce((acc, t) => acc + t.amount, 0);
        const stConcession = student.concession_amount || 0;

        for (const term of terms) {
          // Check if already generated
          const hasExisting = existing.some(e => e.fee_category_id === struct.fee_category_id && e.term_name === term.term_name);
          if (hasExisting) continue;

          // Calculate concession for this specific term
          const termConcession = totalGross > 0 ? (term.amount / totalGross) * stConcession : 0;
          const net = Math.max(0, term.amount - termConcession);

          insertStmt.run(
            student.id,
            struct.fee_category_id,
            year,
            term.term_name,
            term.amount,
            termConcession,
            net,
            net, // balance_due initially equals net_amount
            term.due_date || ''
          );
          generatedCount++;
        }
      }
    }
    return generatedCount;
  });
  return tx();
  } catch (err) {
    console.error("Database error in generateInstallmentsForClass:", err);
    throw err;
  }
}

export function updateStudentInstallment(id, data) {
  const fields = Object.keys(data).map(k => `${k} = @${k}`).join(', ');
  getDb().prepare(`UPDATE student_installments SET ${fields}, updated_at = datetime('now') WHERE id = @id`).run({ ...data, id });
  return getDb().prepare('SELECT * FROM student_installments WHERE id = ?').get(id);
}

export function getPendingInstallmentsCount(year) {
  return getDb().prepare(`SELECT COUNT(*) as c FROM student_installments WHERE academic_year = ? AND status != 'paid'`).get(year).c;
}

// ─────────────────────────────────────────────────────────────────────────────
// Fee Invoices
// ─────────────────────────────────────────────────────────────────────────────

export function getInvoices({ studentId = null, academicYear = null, status = null, search = '', dateFrom = null, dateTo = null, limit = 100, offset = 0 } = {}) {
  let sql = `
    SELECT fi.*, s.name as student_name, s.admission_number,
           s.parent_name, s.parent_mobile,
           c.name as class_name, sec.name as section_name
    FROM fee_invoices fi
    JOIN students s ON fi.student_id = s.id
    LEFT JOIN classes c ON s.class_id = c.id
    LEFT JOIN sections sec ON s.section_id = sec.id
    WHERE 1=1
  `;
  const params = [];
  if (studentId) { sql += ' AND fi.student_id = ?'; params.push(studentId); }
  if (academicYear) { sql += ' AND fi.academic_year = ?'; params.push(academicYear); }
  if (status) { sql += ' AND fi.status = ?'; params.push(status); }
  if (dateFrom) { sql += ' AND fi.invoice_date >= ?'; params.push(dateFrom); }
  if (dateTo) { sql += ' AND fi.invoice_date <= ?'; params.push(dateTo); }
  if (search) {
    sql += ' AND (s.name LIKE ? OR fi.receipt_number LIKE ? OR s.admission_number LIKE ?)';
    const like = `%${search}%`;
    params.push(like, like, like);
  }
  sql += ` ORDER BY fi.created_at DESC LIMIT ? OFFSET ?`;
  params.push(limit, offset);
  return getDb().prepare(sql).all(...params);
}

export function getInvoiceById(id) {
  return getDb().prepare(`
    SELECT fi.*, s.name as student_name, s.admission_number,
           s.parent_name, s.parent_mobile, s.parent_whatsapp,
           c.name as class_name, sec.name as section_name
    FROM fee_invoices fi
    JOIN students s ON fi.student_id = s.id
    LEFT JOIN classes c ON s.class_id = c.id
    LEFT JOIN sections sec ON s.section_id = sec.id
    WHERE fi.id = ?
  `).get(id);
}

export function getInvoiceItems(invoiceId) {
  return getDb().prepare(`
    SELECT fii.*, fc.name as category_name
    FROM fee_invoice_items fii
    LEFT JOIN fee_categories fc ON fii.fee_category_id = fc.id
    WHERE fii.fee_invoice_id = ?
  `).all(invoiceId);
}

export function createInvoice(invoice, items) {
  const db = getDb();
  const tx = db.transaction(() => {
    // 1. Check and generate receipt number if not provided
    if (!invoice.receipt_number) {
      const nextNum = getNextReceiptNumber(invoice.academic_year);
      const settings = getSchoolSettings();
      // Generate formatted receipt number
      const parts = [];
      if (settings.receipt_prefix) {
        parts.push(settings.receipt_prefix);
      }
      if (settings.receipt_year_format !== 'NONE' && invoice.academic_year) {
        const [startYear, endYear] = invoice.academic_year.split('-');
        if (settings.receipt_year_format === 'FY' && startYear && endYear) {
          parts.push(`${startYear.slice(2)}${endYear}`);
        } else if (settings.receipt_year_format === 'YYYY' && startYear) {
          parts.push(startYear);
        } else if (settings.receipt_year_format === 'YY' && startYear) {
          parts.push(startYear.slice(2));
        }
      }
      const paddedNumber = String(nextNum).padStart(settings.receipt_padding || 4, '0');
      parts.push(paddedNumber);
      invoice.receipt_number = parts.join(settings.receipt_separator || '/');
    }

    if (!invoice.receipt_number) {
      throw new Error("Receipt number generation failed");
    }

    const cols = Object.keys(invoice).join(', ');
    const placeholders = Object.keys(invoice).map(k => `@${k}`).join(', ');
    const result = db.prepare(`INSERT INTO fee_invoices (${cols}) VALUES (${placeholders})`).run(invoice);
    const invoiceId = result.lastInsertRowid;

    const insertItem = db.prepare(
      `INSERT INTO fee_invoice_items (fee_invoice_id, fee_category_id, term_name, description, gross_amount, concession_amount, net_amount, student_installment_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    
    let remainingPayment = invoice.paid_amount || 0;

    for (const item of items) {
      insertItem.run(invoiceId, item.fee_category_id, item.term_name || '', item.description, item.gross_amount, item.concession_amount || 0, item.net_amount, item.student_installment_id || null);
      
      // Update student_installments if this item is linked to one
      if (item.student_installment_id && remainingPayment > 0) {
        const amountToPay = Math.min(item.net_amount, remainingPayment);
        db.prepare(`
          UPDATE student_installments 
          SET paid_amount = paid_amount + ?,
              balance_due = balance_due - ?,
              status = CASE WHEN (balance_due - ?) <= 0 THEN 'paid' ELSE 'partial' END
          WHERE id = ?
        `).run(amountToPay, amountToPay, amountToPay, item.student_installment_id);
        remainingPayment -= amountToPay;
      }
    }

    // Record payment in history
    if (invoice.paid_amount > 0) {
      db.prepare(
        `INSERT INTO payment_history (fee_invoice_id, amount_paid, payment_date, payment_mode, payment_reference)
         VALUES (?, ?, ?, ?, ?)`
      ).run(invoiceId, invoice.paid_amount, invoice.invoice_date, invoice.payment_mode || 'Cash', invoice.payment_reference || '');
    }

    return invoiceId;
  });
  const invoiceId = tx();
  return getInvoiceById(invoiceId);
}

export function updateInvoicePayment(id, paidAmount, paymentMode, paymentReference) {
  const invoice = getDb().prepare('SELECT * FROM fee_invoices WHERE id = ?').get(id);
  const newBalance = invoice.net_amount - paidAmount;
  const newStatus = newBalance <= 0 ? 'paid' : 'partial';
  getDb().prepare(
    `UPDATE fee_invoices SET paid_amount = ?, balance_due = ?, status = ?, payment_mode = ?, payment_reference = ?, updated_at = datetime('now') WHERE id = ?`
  ).run(paidAmount, Math.max(0, newBalance), newStatus, paymentMode, paymentReference, id);
  getDb().prepare(
    `INSERT INTO payment_history (fee_invoice_id, amount_paid, payment_date, payment_mode, payment_reference) VALUES (?, ?, date('now'), ?, ?)`
  ).run(id, paidAmount, paymentMode, paymentReference);
  return getInvoiceById(id);
}

export function deleteInvoice(id) {
  const db = getDb();
  
  // Need to reverse the payments on student_installments
  const invoice = db.prepare('SELECT paid_amount FROM fee_invoices WHERE id = ?').get(id);
  if (invoice && invoice.paid_amount > 0) {
    const items = db.prepare('SELECT * FROM fee_invoice_items WHERE fee_invoice_id = ?').all(id);
    let remainingPayment = invoice.paid_amount;
    
    for (const item of items) {
      if (item.student_installment_id && remainingPayment > 0) {
        const amountToReverse = Math.min(item.net_amount, remainingPayment);
        db.prepare(`
          UPDATE student_installments 
          SET paid_amount = MAX(0, paid_amount - ?),
              balance_due = balance_due + ?,
              status = CASE WHEN (balance_due + ?) >= amount THEN 'pending' WHEN (balance_due + ?) > 0 THEN 'partial' ELSE 'paid' END
          WHERE id = ?
        `).run(amountToReverse, amountToReverse, amountToReverse, amountToReverse, item.student_installment_id);
        remainingPayment -= amountToReverse;
      }
    }
  }

  // Delete items first (though cascade might handle it if FK is set, but let's be safe)
  db.prepare('DELETE FROM fee_invoice_items WHERE fee_invoice_id = ?').run(id);
  // Delete invoice
  db.prepare('DELETE FROM fee_invoices WHERE id = ?').run(id);
}

// ─────────────────────────────────────────────────────────────────────────────
// Receipt Sequences
// ─────────────────────────────────────────────────────────────────────────────

export function getNextReceiptNumber(academicYear) {
  const db = getDb();
  const row = db.prepare('SELECT * FROM receipt_sequences WHERE academic_year = ?').get(academicYear);
  if (!row) {
    db.prepare('INSERT INTO receipt_sequences (academic_year, last_number) VALUES (?, 1)').run(academicYear);
    return 1;
  }
  const next = row.last_number + 1;
  db.prepare('UPDATE receipt_sequences SET last_number = ? WHERE academic_year = ?').run(next, academicYear);
  return next;
}

// ─────────────────────────────────────────────────────────────────────────────
// Dashboard Stats
// ─────────────────────────────────────────────────────────────────────────────

export function getDashboardStats(academicYear) {
  const db = getDb();
  const totalStudents = db.prepare('SELECT COUNT(*) as c FROM students WHERE status = ? AND academic_year = ?').get('active', academicYear).c;
  const paidStudents = db.prepare(`
    SELECT COUNT(DISTINCT student_id) as c FROM fee_invoices
    WHERE academic_year = ? AND status = 'paid'
  `).get(academicYear).c;
  const partialStudents = db.prepare(`
    SELECT COUNT(DISTINCT student_id) as c FROM fee_invoices
    WHERE academic_year = ? AND status = 'partial'
  `).get(academicYear).c;
  const overdueStudents = db.prepare(`
    SELECT COUNT(DISTINCT student_id) as c FROM fee_invoices
    WHERE academic_year = ? AND status = 'overdue'
  `).get(academicYear).c;
  const totalCollected = db.prepare(
    `SELECT COALESCE(SUM(amount_paid), 0) as total FROM payment_history ph
     JOIN fee_invoices fi ON ph.fee_invoice_id = fi.id
     WHERE fi.academic_year = ?`
  ).get(academicYear).total;
  const totalPending = db.prepare(
    `SELECT COALESCE(SUM(balance_due), 0) as total FROM student_installments WHERE academic_year = ? AND status != 'paid'`
  ).get(academicYear).total;

  const today = new Date().toISOString().split('T')[0];
  const currentMonthStart = today.substring(0, 8) + '01'; // 'YYYY-MM-01'
  const currentMonthEnd = today.substring(0, 8) + '31';

  // Today's Collection Stats
  const todayCollections = db.prepare(
    `SELECT payment_mode, COALESCE(SUM(amount_paid), 0) as total 
     FROM payment_history 
     WHERE date(payment_date) = ?
     GROUP BY payment_mode`
  ).all(today);

  let todayTotal = 0;
  let todayCash = 0;
  let todayUPI = 0;
  let todayBank = 0;

  todayCollections.forEach(row => {
    todayTotal += row.total;
    const mode = (row.payment_mode || '').toLowerCase();
    if (mode.includes('cash')) todayCash += row.total;
    else if (mode.includes('upi')) todayUPI += row.total;
    else todayBank += row.total;
  });

  // Month Collection Stats
  const monthTotal = db.prepare(
    `SELECT COALESCE(SUM(amount_paid), 0) as total 
     FROM payment_history 
     WHERE date(payment_date) >= ? AND date(payment_date) <= ?`
  ).get(currentMonthStart, currentMonthEnd).total;

  const pendingStudentsToday = db.prepare(`
    SELECT COUNT(DISTINCT student_id) as c FROM student_installments
    WHERE academic_year = ? AND status != 'paid' AND due_date <= ?
  `).get(academicYear, today).c;

  return {
    totalStudents, paidStudents, partialStudents, overdueStudents,
    totalCollected, totalPending, 
    todayTotal, todayCash, todayUPI, todayBank,
    monthTotal, pendingStudentsToday
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Reports
// ─────────────────────────────────────────────────────────────────────────────

export function getCollectionReport({ dateFrom, dateTo, academicYear } = {}) {
  let sql = `
    SELECT fi.invoice_date, fi.receipt_number, fi.paid_amount, fi.net_amount,
           fi.payment_mode, fi.status,
           s.name as student_name, s.admission_number,
           c.name as class_name, sec.name as section_name
    FROM fee_invoices fi
    JOIN students s ON fi.student_id = s.id
    LEFT JOIN classes c ON s.class_id = c.id
    LEFT JOIN sections sec ON s.section_id = sec.id
    WHERE 1=1
  `;
  const params = [];
  if (academicYear) { sql += ' AND fi.academic_year = ?'; params.push(academicYear); }
  if (dateFrom) { sql += ' AND fi.invoice_date >= ?'; params.push(dateFrom); }
  if (dateTo) { sql += ' AND fi.invoice_date <= ?'; params.push(dateTo); }
  sql += ' ORDER BY fi.invoice_date DESC';
  return getDb().prepare(sql).all(...params);
}

export function getPendingFeesReport(academicYear) {
  return getDb().prepare(`
    SELECT fi.*, s.name as student_name, s.admission_number, s.parent_mobile,
           c.name as class_name, sec.name as section_name
    FROM fee_invoices fi
    JOIN students s ON fi.student_id = s.id
    LEFT JOIN classes c ON s.class_id = c.id
    LEFT JOIN sections sec ON s.section_id = sec.id
    WHERE fi.academic_year = ? AND fi.status != 'paid'
    ORDER BY fi.balance_due DESC
  `).all(academicYear);
}

export function getMonthlyCollectionTrend(academicYear) {
  return getDb().prepare(`
    SELECT strftime('%Y-%m', invoice_date) as month,
           SUM(paid_amount) as collected,
           SUM(balance_due) as pending,
           COUNT(*) as receipt_count
    FROM fee_invoices
    WHERE academic_year = ?
    GROUP BY month
    ORDER BY month
  `).all(academicYear);
}

export function getDefaulters(academicYear, filter = 'all') {
  let sql = `
    SELECT si.*, s.name as student_name, s.admission_number, s.parent_mobile, s.parent_whatsapp,
           c.name as class_name, sec.name as section_name, fc.name as category_name
    FROM student_installments si
    JOIN students s ON si.student_id = s.id
    LEFT JOIN classes c ON s.class_id = c.id
    LEFT JOIN sections sec ON s.section_id = sec.id
    LEFT JOIN fee_categories fc ON si.fee_category_id = fc.id
    WHERE si.academic_year = ? AND si.status != 'paid'
  `;
  
  const today = new Date().toISOString().split('T')[0];
  const nextWeek = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];
  const params = [academicYear];

  if (filter === 'overdue') {
    sql += ' AND si.due_date < ? AND si.due_date != ""';
    params.push(today);
  } else if (filter === 'due_today') {
    sql += ' AND si.due_date = ?';
    params.push(today);
  } else if (filter === 'due_this_week') {
    sql += ' AND si.due_date >= ? AND si.due_date <= ?';
    params.push(today, nextWeek);
  } else if (filter === 'transport') {
    sql += " AND fc.name LIKE '%Transport%'";
  } else if (filter === 'hostel') {
    sql += " AND fc.name LIKE '%Hostel%'";
  }
  
  sql += ' ORDER BY si.due_date ASC, c.sort_order ASC';
  const rows = getDb().prepare(sql).all(...params);

  // Group by student_id
  const studentMap = {};
  for (const row of rows) {
    if (!studentMap[row.student_id]) {
      studentMap[row.student_id] = {
        id: row.student_id,
        student_name: row.student_name,
        admission_number: row.admission_number,
        parent_mobile: row.parent_mobile,
        parent_whatsapp: row.parent_whatsapp,
        class_name: row.class_name,
        section_name: row.section_name,
        balance_due: 0,
        due_date: row.due_date,
        items: []
      };
    }
    
    studentMap[row.student_id].balance_due += row.balance_due;
    studentMap[row.student_id].items.push({
      id: row.id,
      category_name: row.category_name,
      term_name: row.term_name,
      balance_due: row.balance_due,
      due_date: row.due_date
    });

    // Use earliest due date for sorting/display
    if (row.due_date && (!studentMap[row.student_id].due_date || row.due_date < studentMap[row.student_id].due_date)) {
      studentMap[row.student_id].due_date = row.due_date;
    }
  }

  return Object.values(studentMap);
}

export function getClassWiseCollection(academicYear) {
  return getDb().prepare(`
    SELECT c.name as class_name, c.sort_order,
           COUNT(DISTINCT fi.student_id) as student_count,
           SUM(fi.net_amount) as total_billed,
           SUM(fi.paid_amount) as total_collected,
           SUM(fi.balance_due) as total_pending
    FROM fee_invoices fi
    JOIN students s ON fi.student_id = s.id
    LEFT JOIN classes c ON s.class_id = c.id
    WHERE fi.academic_year = ?
    GROUP BY s.class_id
    ORDER BY c.sort_order
  `).all(academicYear);
}

// ─────────────────────────────────────────────────────────────────────────────
// Reminder Templates
// ─────────────────────────────────────────────────────────────────────────────

export function getReminderTemplates() {
  return getDb().prepare('SELECT * FROM reminder_templates WHERE is_active = 1').all();
}

export function updateReminderTemplate(id, data) {
  const fields = Object.keys(data).map(k => `${k} = @${k}`).join(', ');
  getDb().prepare(`UPDATE reminder_templates SET ${fields} WHERE id = @id`).run({ ...data, id });
}

// ─────────────────────────────────────────────────────────────────────────────
// Global Search
// ─────────────────────────────────────────────────────────────────────────────

export function getGlobalSearchIndex() {
  const db = getDb();
  
  // Combine all searchable entities into a flat list
  const results = [];

  // Students (Search by Name, Admission Number, Parent Name, Parent Mobile, Class, Section)
  const students = db.prepare(`
    SELECT s.id, s.name, s.admission_number, s.parent_name, s.parent_mobile, 
           c.name as class_name, sec.name as section_name
    FROM students s
    LEFT JOIN classes c ON s.class_id = c.id
    LEFT JOIN sections sec ON s.section_id = sec.id
  `).all();
  
  for (const s of students) {
    const className = s.class_name ? s.class_name : '';
    const secName = s.section_name ? s.section_name : '';
    const parentName = s.parent_name || '';
    const parentMobile = s.parent_mobile || '';
    
    // Add student record
    results.push({
      type: 'student',
      id: s.id.toString(),
      title: s.name,
      subtitle: `Class ${className} ${secName} | Adm: ${s.admission_number}`,
      searchable: `${s.name} ${s.admission_number} ${className} ${secName} ${parentName} ${parentMobile}`,
      link: `/students/${s.id}`
    });
    
    // Add parent record (deduplicated by UI or search if multiple kids, but here distinct per student)
    if (parentName || parentMobile) {
      results.push({
        type: 'parent',
        id: `p_${s.id}`,
        title: parentName || 'Parent',
        subtitle: `${parentMobile} | Parent of ${s.name}`,
        searchable: `${parentName} ${parentMobile} ${s.name}`,
        link: `/students/${s.id}`
      });
    }
  }

  // Invoices/Receipts
  const invoices = db.prepare(`
    SELECT fi.id, fi.receipt_number, fi.payment_reference, fi.net_amount, s.name as student_name
    FROM fee_invoices fi
    JOIN students s ON fi.student_id = s.id
  `).all();
  
  for (const fi of invoices) {
    results.push({
      type: 'receipt',
      id: fi.id.toString(),
      title: `Receipt ${fi.receipt_number}`,
      subtitle: `₹${fi.net_amount} | ${fi.student_name}`,
      searchable: `${fi.receipt_number} ${fi.payment_reference || ''} ${fi.student_name}`,
      link: `/fee-history?search=${fi.receipt_number}`
    });
  }

  // Classes
  const classes = db.prepare('SELECT id, name FROM classes').all();
  for (const c of classes) {
    results.push({
      type: 'class',
      id: c.id.toString(),
      title: c.name,
      subtitle: 'Class',
      searchable: c.name,
      link: `/students?classId=${c.id}`
    });
  }

  return results;
}

// ─────────────────────────────────────────────────────────────────────────────
// Backup helpers
// ─────────────────────────────────────────────────────────────────────────────

export function getDatabasePath(userDataPath) {
  return path.join(userDataPath, 'database.db');
}

export function closeDatabase() {
  if (db) { db.close(); db = null; }
}
