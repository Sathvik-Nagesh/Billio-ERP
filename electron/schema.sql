-- ============================================================
-- Billio School Fee Management — SQLite Schema
-- Applied once on first launch via database.js
-- ============================================================

PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

-- ─── School Settings ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS school_settings (
  id                    INTEGER PRIMARY KEY CHECK (id = 1),
  name                  TEXT    NOT NULL DEFAULT 'My School',
  logo                  TEXT,            -- base64 data URL
  address               TEXT    DEFAULT '',
  phone                 TEXT    DEFAULT '',
  email                 TEXT    DEFAULT '',
  principal_name        TEXT    DEFAULT '',
  website               TEXT    DEFAULT '',
  gstin                 TEXT    DEFAULT '',
  upi_id                TEXT    DEFAULT '',
  signature             TEXT,            -- file path
  seal                  TEXT,            -- file path
  id_card_settings      TEXT    DEFAULT '{}',
  accent_color          TEXT    DEFAULT '#2563eb',
  receipt_prefix        TEXT    DEFAULT 'REC',
  receipt_year_format   TEXT    DEFAULT 'FY',   -- FY | YYYY | YY | NONE
  receipt_separator     TEXT    DEFAULT '/',
  receipt_padding       INTEGER DEFAULT 4,
  receipt_start_number  INTEGER DEFAULT 1,
  admission_prefix      TEXT    DEFAULT 'ADM',
  admission_year_format TEXT    DEFAULT 'YYYY', -- FY | YYYY | YY | NONE
  admission_padding     INTEGER DEFAULT 4,
  last_admission_number INTEGER DEFAULT 0,
  bank_name             TEXT    DEFAULT '',
  account_number        TEXT    DEFAULT '',
  ifsc_code             TEXT    DEFAULT '',
  branch                TEXT    DEFAULT '',
  terms_conditions      TEXT    DEFAULT 'Thank you for your payment. This receipt is computer generated and valid without signature.',
  academic_year         TEXT    DEFAULT '2025-26',
  template_id           TEXT    DEFAULT 'modern',
  receipt_watermark_settings TEXT DEFAULT '{}',
  theme_mode            TEXT    DEFAULT 'light',
  created_at            TEXT    DEFAULT (datetime('now')),
  updated_at            TEXT    DEFAULT (datetime('now'))
);

-- ─── Classes ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS classes (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT    NOT NULL UNIQUE,
  sort_order INTEGER NOT NULL DEFAULT 0
);

-- ─── Sections ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS sections (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT    NOT NULL UNIQUE,
  sort_order INTEGER NOT NULL DEFAULT 0
);

-- ─── Students ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS students (
  id                 INTEGER PRIMARY KEY AUTOINCREMENT,
  name               TEXT    NOT NULL,
  admission_number   TEXT    NOT NULL UNIQUE,
  roll_number        TEXT    DEFAULT '',
  class_id           INTEGER REFERENCES classes(id) ON DELETE SET NULL,
  section_id         INTEGER REFERENCES sections(id) ON DELETE SET NULL,
  academic_year      TEXT    NOT NULL DEFAULT '2025-26',
  parent_name        TEXT    DEFAULT '',
  parent_mobile      TEXT    DEFAULT '',
  parent_whatsapp    TEXT    DEFAULT '',
  parent_email       TEXT    DEFAULT '',
  address            TEXT    DEFAULT '',
  date_of_birth      TEXT    DEFAULT '',
  blood_group        TEXT    DEFAULT '',
  gender             TEXT    DEFAULT '',  -- Male | Female | Other
  secondary_contact  TEXT    DEFAULT '',
  transport_required INTEGER DEFAULT 0,  -- 0 | 1
  hostel_required    INTEGER DEFAULT 0,  -- 0 | 1
  photo              TEXT,               -- base64 data URL
  concession_amount  REAL    DEFAULT 0,
  concession_reason  TEXT    DEFAULT '',
  status             TEXT    DEFAULT 'active', -- active | inactive | alumni
  created_at         TEXT    DEFAULT (datetime('now')),
  updated_at         TEXT    DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_students_class    ON students(class_id);
CREATE INDEX IF NOT EXISTS idx_students_section  ON students(section_id);
CREATE INDEX IF NOT EXISTS idx_students_year     ON students(academic_year);
CREATE INDEX IF NOT EXISTS idx_students_status   ON students(status);
CREATE INDEX IF NOT EXISTS idx_students_name     ON students(name);
CREATE INDEX IF NOT EXISTS idx_students_adm      ON students(admission_number);
CREATE INDEX IF NOT EXISTS idx_students_mobile   ON students(parent_mobile);

-- ─── Fee Categories ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS fee_categories (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT    NOT NULL UNIQUE,
  description TEXT    DEFAULT '',
  is_active   INTEGER DEFAULT 1,
  sort_order  INTEGER DEFAULT 0,
  created_at  TEXT    DEFAULT (datetime('now'))
);

-- ─── Fee Structures ──────────────────────────────────────────
-- Defines how much a class pays per fee category per academic year
CREATE TABLE IF NOT EXISTS fee_structures (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  class_id        INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  fee_category_id INTEGER NOT NULL REFERENCES fee_categories(id) ON DELETE CASCADE,
  academic_year   TEXT    NOT NULL DEFAULT '2025-26',
  amount          REAL    NOT NULL DEFAULT 0,
  created_at      TEXT    DEFAULT (datetime('now')),
  updated_at      TEXT    DEFAULT (datetime('now')),
  UNIQUE(class_id, fee_category_id, academic_year)
);

CREATE INDEX IF NOT EXISTS idx_fee_structures_class ON fee_structures(class_id, academic_year);

-- ─── Installment Plans ───────────────────────────────────────
-- Optional term-based breakdown for a fee structure
CREATE TABLE IF NOT EXISTS installment_plans (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  fee_structure_id INTEGER NOT NULL REFERENCES fee_structures(id) ON DELETE CASCADE,
  term_name        TEXT    NOT NULL,   -- e.g. "Term 1", "Q1", "June"
  amount           REAL    NOT NULL DEFAULT 0,
  due_date         TEXT    NOT NULL DEFAULT '',
  sort_order       INTEGER DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_installments_structure ON installment_plans(fee_structure_id);

-- ─── Student Installments ────────────────────────────────────
-- Tracks the specific generated bills for a student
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
  status TEXT DEFAULT 'pending', -- pending | partial | paid | overdue
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_stud_inst_student ON student_installments(student_id);
CREATE INDEX IF NOT EXISTS idx_stud_inst_year ON student_installments(academic_year);
CREATE INDEX IF NOT EXISTS idx_stud_inst_status ON student_installments(status);

-- ─── Fee Invoices (Receipts) ─────────────────────────────────
CREATE TABLE IF NOT EXISTS fee_invoices (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id        INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  academic_year     TEXT    NOT NULL DEFAULT '2025-26',
  receipt_number    TEXT    NOT NULL UNIQUE,
  invoice_date      TEXT    NOT NULL DEFAULT (date('now')),
  due_date          TEXT    DEFAULT '',
  gross_amount      REAL    NOT NULL DEFAULT 0,
  concession_amount REAL    NOT NULL DEFAULT 0,
  net_amount        REAL    NOT NULL DEFAULT 0,  -- gross - concession
  paid_amount       REAL    NOT NULL DEFAULT 0,
  balance_due       REAL    NOT NULL DEFAULT 0,  -- net - paid
  status            TEXT    NOT NULL DEFAULT 'paid', -- paid | partial | pending | overdue
  payment_mode      TEXT    DEFAULT 'Cash',  -- Cash | Cheque | UPI | Bank Transfer | DD | Online
  payment_reference TEXT    DEFAULT '',      -- cheque no, transaction ID, etc.
  template_id       TEXT    DEFAULT 'modern',
  notes             TEXT    DEFAULT '',
  created_at        TEXT    DEFAULT (datetime('now')),
  updated_at        TEXT    DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_invoices_student ON fee_invoices(student_id);
CREATE INDEX IF NOT EXISTS idx_invoices_year    ON fee_invoices(academic_year);
CREATE INDEX IF NOT EXISTS idx_invoices_status  ON fee_invoices(status);
CREATE INDEX IF NOT EXISTS idx_invoices_date    ON fee_invoices(invoice_date);
CREATE INDEX IF NOT EXISTS idx_receipts_number  ON fee_invoices(receipt_number);

-- ─── Fee Invoice Items (Line Items) ──────────────────────────
CREATE TABLE IF NOT EXISTS fee_invoice_items (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  fee_invoice_id    INTEGER NOT NULL REFERENCES fee_invoices(id) ON DELETE CASCADE,
  fee_category_id   INTEGER REFERENCES fee_categories(id) ON DELETE SET NULL,
  term_name         TEXT    DEFAULT '',   -- blank if not term-based
  description       TEXT    NOT NULL DEFAULT '',
  gross_amount      REAL    NOT NULL DEFAULT 0,
  concession_amount REAL    NOT NULL DEFAULT 0,
  net_amount        REAL    NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_invoice_items_invoice ON fee_invoice_items(fee_invoice_id);

-- ─── Payment History ─────────────────────────────────────────
-- Each time money is collected against an invoice (supports partial payments)
CREATE TABLE IF NOT EXISTS payment_history (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  fee_invoice_id    INTEGER NOT NULL REFERENCES fee_invoices(id) ON DELETE CASCADE,
  amount_paid       REAL    NOT NULL DEFAULT 0,
  payment_date      TEXT    NOT NULL DEFAULT (date('now')),
  payment_mode      TEXT    DEFAULT 'Cash',
  payment_reference TEXT    DEFAULT '',
  notes             TEXT    DEFAULT '',
  created_at        TEXT    DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_payments_invoice ON payment_history(fee_invoice_id);
CREATE INDEX IF NOT EXISTS idx_payments_date    ON payment_history(payment_date);

-- ─── Receipt Sequences ───────────────────────────────────────
CREATE TABLE IF NOT EXISTS receipt_sequences (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  academic_year TEXT    NOT NULL UNIQUE,
  last_number   INTEGER NOT NULL DEFAULT 0
);

-- ─── Reminder Templates ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS reminder_templates (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT    NOT NULL UNIQUE,
  type          TEXT    NOT NULL DEFAULT 'whatsapp',  -- whatsapp | sms
  template_text TEXT    NOT NULL,
  is_active     INTEGER DEFAULT 1
);

-- ============================================================
-- SEED DATA
-- ============================================================

-- School settings (single row)
INSERT OR IGNORE INTO school_settings (id) VALUES (1);

-- Default classes
INSERT OR IGNORE INTO classes (name, sort_order) VALUES
  ('Nursery',  1),
  ('LKG',      2),
  ('UKG',      3),
  ('Class 1',  4),
  ('Class 2',  5),
  ('Class 3',  6),
  ('Class 4',  7),
  ('Class 5',  8),
  ('Class 6',  9),
  ('Class 7',  10),
  ('Class 8',  11),
  ('Class 9',  12),
  ('Class 10', 13),
  ('Class 11', 14),
  ('Class 12', 15);

-- Default sections
INSERT OR IGNORE INTO sections (name, sort_order) VALUES
  ('A', 1),
  ('B', 2),
  ('C', 3),
  ('D', 4);

-- Default fee categories
INSERT OR IGNORE INTO fee_categories (name, description, sort_order) VALUES
  ('Tuition Fee',       'Monthly tuition charges',         1),
  ('Admission Fee',     'One-time admission charges',      2),
  ('Exam Fee',          'Term/annual examination charges', 3),
  ('Lab Fee',           'Laboratory usage charges',        4),
  ('Library Fee',       'Library membership charges',      5),
  ('Transport Fee',     'School bus/van charges',          6),
  ('Hostel Fee',        'Boarding charges',                7),
  ('Miscellaneous Fee', 'Other charges',                   8);

-- Default reminder templates
INSERT OR IGNORE INTO reminder_templates (name, type, template_text) VALUES
  ('Fee Due Reminder', 'whatsapp',
   'Dear {parent_name}, this is a reminder that the fee of ₹{amount} for {student_name} ({class}) is due on {due_date}. Please make the payment at the earliest. — {school_name}'),
  ('Fee Overdue Alert', 'whatsapp',
   'Dear {parent_name}, the fee of ₹{amount} for {student_name} ({class}) was due on {due_date} and is now overdue. Kindly clear the dues immediately. — {school_name}'),
  ('Payment Confirmation', 'whatsapp',
   'Dear {parent_name}, we confirm receipt of ₹{amount} towards fee for {student_name} ({class}). Receipt No: {receipt_number}. — {school_name}');
