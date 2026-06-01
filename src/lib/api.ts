// Robust LocalStorage-backed Browser fallback for development outside Electron
import type { SchoolSettings, Class, Section, Student, FeeCategory, FeeStructure, InstallmentPlan, FeeInvoice, FeeInvoiceItem, PaymentMode } from '@/types';

function createBrowserFallback() {
  // Helper to load/save items from localStorage
  const getStorage = <T>(key: string, defaults: T[] = []): T[] => {
    const val = localStorage.getItem(`billio_${key}`);
    if (!val) {
      localStorage.setItem(`billio_${key}`, JSON.stringify(defaults));
      return defaults;
    }
    return JSON.parse(val);
  };

  const saveStorage = <T>(key: string, data: T[]) => {
    localStorage.setItem(`billio_${key}`, JSON.stringify(data));
  };

  // Seed default data if completely empty
  const defaultClasses: Class[] = [
    { id: 1, name: 'Nursery', sort_order: 1 },
    { id: 2, name: 'LKG', sort_order: 2 },
    { id: 3, name: 'UKG', sort_order: 3 },
    { id: 4, name: 'Class 1', sort_order: 4 },
    { id: 5, name: 'Class 2', sort_order: 5 }
  ];

  const defaultSections: Section[] = [
    { id: 1, name: 'A', sort_order: 1 },
    { id: 2, name: 'B', sort_order: 2 }
  ];

  const defaultCategories: FeeCategory[] = [
    { id: 1, name: 'Tuition Fee', description: 'Monthly tuition charges', is_active: 1, sort_order: 1, created_at: '' },
    { id: 2, name: 'Admission Fee', description: 'One-time admission charges', is_active: 1, sort_order: 2, created_at: '' },
    { id: 3, name: 'Exam Fee', description: 'Examination charges', is_active: 1, sort_order: 3, created_at: '' }
  ];

  const defaultSchool: SchoolSettings = {
    id: 1, name: 'Billio Demo School', logo: null, address: 'Bangalore, Karnataka, India',
    phone: '9876543210', email: 'info@billioschool.edu', principal_name: 'Dr. Jane Doe',
    website: 'www.billioschool.edu', gstin: '29AAAAA0000A1Z5', upi_id: 'billioschool@okaxis',
    signature: null, seal: null, accent_color: '#2563eb', receipt_prefix: 'REC',
    receipt_year_format: 'FY', receipt_separator: '/', receipt_padding: 4,
    receipt_start_number: 1, bank_name: 'HDFC Bank', account_number: '501002003004',
    ifsc_code: 'HDFC0000123', branch: 'Koramangala', terms_conditions: 'This receipt is computer generated and valid without signature.',
    academic_year: '2025-26', template_id: 'modern', admission_prefix: 'ADM',
    admission_year_format: 'YY', admission_padding: 4, last_admission_number: 0,
    id_card_settings: '{}', receipt_watermark_settings: '{}',
    created_at: '', updated_at: ''
  };

  // Initialize store entries
  getStorage('classes', defaultClasses);
  getStorage('sections', defaultSections);
  getStorage('feeCategories', defaultCategories);
  if (!localStorage.getItem('billio_school')) {
    localStorage.setItem('billio_school', JSON.stringify(defaultSchool));
  }

  return {
    app: {
      getVersion: async () => '1.0.0-browser',
      openExternal: async (url: string) => { window.open(url, '_blank'); },
      saveAsset: async (fileName: string, base64Data: string) => {
        localStorage.setItem(`billio_asset_${fileName}`, base64Data);
        return `data/assets/${fileName}`;
      },
      readAsset: async (relPath: string) => {
        if (!relPath) return null;
        if (relPath.startsWith('data:image')) return relPath;
        const fileName = relPath.split('/').pop();
        return localStorage.getItem(`billio_asset_${fileName}`) || null;
      }
    },
    updater: {
      check: async () => ({ status: 'dev-mode', message: 'Disabled in browser' }),
      download: async () => ({ status: 'success' }),
      install: async () => {},
      on: () => {},
      off: () => {},
    },
    school: {
      get: async (): Promise<SchoolSettings> => {
        const item = localStorage.getItem('billio_school');
        return item ? JSON.parse(item) : defaultSchool;
      },
      update: async (data: Partial<SchoolSettings>): Promise<SchoolSettings> => {
        const current = JSON.parse(localStorage.getItem('billio_school') || JSON.stringify(defaultSchool));
        const updated = { ...current, ...data, updated_at: new Date().toISOString() };
        localStorage.setItem('billio_school', JSON.stringify(updated));
        return updated;
      },
    },
    classes: {
      list: async (): Promise<Class[]> => getStorage<Class>('classes'),
      add: async (name: string): Promise<Class> => {
        const list = getStorage<Class>('classes');
        const nextId = list.reduce((max, c) => Math.max(max, c.id), 0) + 1;
        const newClass: Class = { id: nextId, name, sort_order: nextId };
        list.push(newClass);
        saveStorage('classes', list);
        return newClass;
      },
      update: async (id: number, name: string): Promise<void> => {
        const list = getStorage<Class>('classes');
        const updated = list.map(c => c.id === id ? { ...c, name } : c);
        saveStorage('classes', updated);
      },
      delete: async (id: number): Promise<void> => {
        const list = getStorage<Class>('classes');
        const filtered = list.filter(c => c.id !== id);
        saveStorage('classes', filtered);
      },
    },
    sections: {
      list: async (): Promise<Section[]> => getStorage<Section>('sections'),
      add: async (name: string): Promise<Section> => {
        const list = getStorage<Section>('sections');
        const nextId = list.reduce((max, s) => Math.max(max, s.id), 0) + 1;
        const newSection: Section = { id: nextId, name, sort_order: nextId };
        list.push(newSection);
        saveStorage('sections', list);
        return newSection;
      },
      update: async (id: number, name: string): Promise<void> => {
        const list = getStorage<Section>('sections');
        const updated = list.map(s => s.id === id ? { ...s, name } : s);
        saveStorage('sections', updated);
      },
      delete: async (id: number): Promise<void> => {
        const list = getStorage<Section>('sections');
        const filtered = list.filter(s => s.id !== id);
        saveStorage('sections', filtered);
      },
    },
    students: {
      list: async (filters: any = {}): Promise<Student[]> => {
        let students = getStorage<Student>('students');
        if (filters.status) students = students.filter(s => s.status === filters.status);
        if (filters.classId) students = students.filter(s => s.class_id === filters.classId);
        if (filters.sectionId) students = students.filter(s => s.section_id === filters.sectionId);
        if (filters.search) {
          const sTerm = filters.search.toLowerCase();
          students = students.filter(s => 
            s.name.toLowerCase().includes(sTerm) || 
            s.admission_number.toLowerCase().includes(sTerm) ||
            (s.parent_name && s.parent_name.toLowerCase().includes(sTerm))
          );
        }
        
        // Populate class names
        const classes = getStorage<Class>('classes');
        const sections = getStorage<Section>('sections');
        return students.map(s => ({
          ...s,
          class_name: classes.find(c => c.id === s.class_id)?.name || '',
          section_name: sections.find(sec => sec.id === s.section_id)?.name || ''
        }));
      },
      get: async (id: number): Promise<Student | null> => {
        const students = getStorage<Student>('students');
        const s = students.find(s => s.id === id) || null;
        if (s) {
          const classes = getStorage<Class>('classes');
          const sections = getStorage<Section>('sections');
          s.class_name = classes.find(c => c.id === s.class_id)?.name || '';
          s.section_name = sections.find(sec => sec.id === s.section_id)?.name || '';
        }
        return s;
      },
      create: async (data: any): Promise<Student> => {
        const list = getStorage<Student>('students');
        const nextId = list.reduce((max, s) => Math.max(max, s.id), 0) + 1;
        const newStudent: Student = {
          ...data,
          id: nextId,
          status: data.status || 'active',
          concession_amount: Number(data.concession_amount || 0),
          created_at: new Date().toISOString()
        };
        list.push(newStudent);
        saveStorage('students', list);
        return newStudent;
      },
      update: async (id: number, data: any): Promise<Student> => {
        const list = getStorage<Student>('students');
        const index = list.findIndex(s => s.id === id);
        if (index === -1) throw new Error('Student not found');
        const updatedStudent = { ...list[index], ...data, updated_at: new Date().toISOString() };
        list[index] = updatedStudent;
        saveStorage('students', list);
        return updatedStudent;
      },
      delete: async (id: number): Promise<void> => {
        const list = getStorage<Student>('students');
        saveStorage('students', list.filter(s => s.id !== id));
      },
    },
    feeCategories: {
      list: async (): Promise<FeeCategory[]> => getStorage<FeeCategory>('feeCategories').filter(c => c.is_active === 1),
      listAll: async (): Promise<FeeCategory[]> => getStorage<FeeCategory>('feeCategories'),
      create: async (data: any): Promise<FeeCategory> => {
        const list = getStorage<FeeCategory>('feeCategories');
        const nextId = list.reduce((max, c) => Math.max(max, c.id), 0) + 1;
        const newCat: FeeCategory = {
          id: nextId,
          name: data.name,
          description: data.description || '',
          is_active: 1,
          sort_order: nextId,
          created_at: new Date().toISOString()
        };
        list.push(newCat);
        saveStorage('feeCategories', list);
        return newCat;
      },
      update: async (id: number, data: any): Promise<void> => {
        const list = getStorage<FeeCategory>('feeCategories');
        const updated = list.map(c => c.id === id ? { ...c, ...data } : c);
        saveStorage('feeCategories', updated);
      },
      delete: async (id: number): Promise<void> => {
        const list = getStorage<FeeCategory>('feeCategories');
        const updated = list.map(c => c.id === id ? { ...c, is_active: 0 } : c);
        saveStorage('feeCategories', updated);
      },
    },

    feeStructures: {
      list: async (academicYear: string): Promise<FeeStructure[]> => {
        const list = getStorage<FeeStructure>('feeStructures');
        const classes = getStorage<Class>('classes');
        const categories = getStorage<FeeCategory>('feeCategories');
        return list
          .filter(fs => fs.academic_year === academicYear)
          .map(fs => ({
            ...fs,
            class_name: classes.find(c => c.id === fs.class_id)?.name || '',
            category_name: categories.find(c => c.id === fs.fee_category_id)?.name || ''
          }));
      },
      upsert: async (classId: number, feeCategoryId: number, academicYear: string, amount: number): Promise<FeeStructure> => {
        const list = getStorage<FeeStructure>('feeStructures');
        const existingIndex = list.findIndex(fs => 
          fs.class_id === classId && 
          fs.fee_category_id === feeCategoryId && 
          fs.academic_year === academicYear
        );

        const record = {
          class_id: classId,
          fee_category_id: feeCategoryId,
          academic_year: academicYear,
          amount: Number(amount),
          updated_at: new Date().toISOString()
        };

        if (existingIndex !== -1) {
          list[existingIndex] = { ...list[existingIndex], ...record };
          saveStorage('feeStructures', list);
          return list[existingIndex];
        } else {
          const nextId = list.reduce((max, fs) => Math.max(max, fs.id || 0), 0) + 1;
          const newFS = { id: nextId, ...record, created_at: new Date().toISOString() } as FeeStructure;
          list.push(newFS);
          saveStorage('feeStructures', list);
          return newFS;
        }
      },
      delete: async (id: number): Promise<void> => {
        const list = getStorage<FeeStructure>('feeStructures');
        saveStorage('feeStructures', list.filter(fs => fs.id !== id));
      },
    },
    installments: {
      get: async (feeStructureId: number): Promise<InstallmentPlan[]> => {
        const list = getStorage<InstallmentPlan>('installments');
        return list.filter(i => i.fee_structure_id === feeStructureId).sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
      },
      set: async (feeStructureId: number, installments: any[]): Promise<void> => {
        const list = getStorage<InstallmentPlan>('installments');
        const cleanList = list.filter(i => i.fee_structure_id !== feeStructureId);
        const newItems = installments.map((inst, idx) => ({
          id: Math.random(), // simple mock id
          fee_structure_id: feeStructureId,
          term_name: inst.term_name,
          amount: Number(inst.amount),
          due_date: inst.due_date,
          sort_order: idx
        }));
        saveStorage('installments', [...cleanList, ...newItems]);
      },
    },
    studentInstallments: {
      list: async (studentId: number, year: string): Promise<any[]> => {
        const list = getStorage<any>('studentInstallments');
        const categories = getStorage<FeeCategory>('feeCategories');
        return list
          .filter(si => si.student_id === studentId && si.academic_year === year)
          .map(si => ({
            ...si,
            category_name: categories.find(c => c.id === si.fee_category_id)?.name || ''
          }))
          .sort((a, b) => new Date(a.due_date || '').getTime() - new Date(b.due_date || '').getTime());
      },
      generateForClass: async (classId: number, year: string): Promise<number> => {
        // Mock implementation does nothing, as it's complex for localStorage
        console.warn('generateForClass is mocked in browser and does nothing.');
        return 0;
      },
      update: async (id: number, data: any): Promise<any> => {
        const list = getStorage<any>('studentInstallments');
        const idx = list.findIndex(si => si.id === id);
        if (idx !== -1) {
          list[idx] = { ...list[idx], ...data, updated_at: new Date().toISOString() };
          saveStorage('studentInstallments', list);
          return list[idx];
        }
        return null;
      },
      getPendingCount: async (year: string): Promise<number> => {
        const list = getStorage<any>('studentInstallments');
        return list.filter(si => si.academic_year === year && si.status !== 'paid').length;
      }
    },
    invoices: {
      list: async (filters: any = {}): Promise<FeeInvoice[]> => {
        let list = getStorage<FeeInvoice>('invoices');
        if (filters.studentId) list = list.filter(i => i.student_id === filters.studentId);
        if (filters.academicYear) list = list.filter(i => i.academic_year === filters.academicYear);
        if (filters.status) list = list.filter(i => i.status === filters.status);
        
        const students = getStorage<Student>('students');
        const classes = getStorage<Class>('classes');
        const sections = getStorage<Section>('sections');

        return list.map(inv => {
          const student = students.find(s => s.id === inv.student_id);
          return {
            ...inv,
            student_name: student?.name || '',
            admission_number: student?.admission_number || '',
            parent_name: student?.parent_name || '',
            parent_mobile: student?.parent_mobile || '',
            class_name: classes.find(c => c.id === student?.class_id)?.name || '',
            section_name: sections.find(s => s.id === student?.section_id)?.name || ''
          };
        }).sort((a, b) => new Date(b.created_at || '').getTime() - new Date(a.created_at || '').getTime());
      },
      get: async (id: number): Promise<FeeInvoice | null> => {
        const invoices = getStorage<FeeInvoice>('invoices');
        const inv = invoices.find(i => i.id === id);
        if (!inv) return null;

        const students = getStorage<Student>('students');
        const classes = getStorage<Class>('classes');
        const sections = getStorage<Section>('sections');
        const student = students.find(s => s.id === inv.student_id);

        return {
          ...inv,
          student_name: student?.name || '',
          admission_number: student?.admission_number || '',
          parent_name: student?.parent_name || '',
          parent_mobile: student?.parent_mobile || '',
          parent_whatsapp: student?.parent_whatsapp || '',
          class_name: classes.find(c => c.id === student?.class_id)?.name || '',
          section_name: sections.find(s => s.id === student?.section_id)?.name || ''
        };
      },
      items: async (invoiceId: number): Promise<FeeInvoiceItem[]> => {
        const list = getStorage<FeeInvoiceItem>('invoiceItems');
        const categories = getStorage<FeeCategory>('feeCategories');
        return list
          .filter(item => item.fee_invoice_id === invoiceId)
          .map(item => ({
            ...item,
            category_name: categories.find(c => c.id === item.fee_category_id)?.name || ''
          }));
      },
      create: async (invoice: any, items: any[]): Promise<FeeInvoice> => {
        const invoices = getStorage<FeeInvoice>('invoices');
        const nextId = invoices.reduce((max, i) => Math.max(max, i.id), 0) + 1;
        const newInvoice: FeeInvoice = {
          ...invoice,
          id: nextId,
          created_at: new Date().toISOString()
        };
        invoices.push(newInvoice);
        saveStorage('invoices', invoices);

        // Save items
        const invoiceItems = getStorage<FeeInvoiceItem>('invoiceItems');
        const mappedItems = items.map((item, idx) => ({
          id: invoiceItems.reduce((max, i) => Math.max(max, i.id || 0), 0) + 1 + idx,
          fee_invoice_id: nextId,
          fee_category_id: item.fee_category_id,
          term_name: item.term_name || '',
          description: item.description || '',
          gross_amount: Number(item.gross_amount),
          concession_amount: Number(item.concession_amount || 0),
          net_amount: Number(item.net_amount)
        }));
        saveStorage('invoiceItems', [...invoiceItems, ...mappedItems]);

        return newInvoice;
      },
      updatePayment: async (id: number, paidAmount: number, paymentMode: string, paymentReference: string): Promise<FeeInvoice> => {
        const invoices = getStorage<FeeInvoice>('invoices');
        const idx = invoices.findIndex(i => i.id === id);
        if (idx === -1) throw new Error('Invoice not found');
        const inv = invoices[idx];
        const updatedPaid = Number(inv.paid_amount) + Number(paidAmount);
        const newBalance = Math.max(0, Number(inv.net_amount) - updatedPaid);
        
        invoices[idx] = {
          ...inv,
          paid_amount: updatedPaid,
          balance_due: newBalance,
          status: newBalance <= 0 ? 'paid' : 'partial',
          payment_mode: paymentMode as PaymentMode,
          payment_reference: paymentReference,
          updated_at: new Date().toISOString()
        };
        saveStorage('invoices', invoices);
        return invoices[idx];
      },
      delete: async (id: number): Promise<void> => {
        const invoices = getStorage<FeeInvoice>('invoices');
        const invoiceItems = getStorage<FeeInvoiceItem>('invoiceItems');
        saveStorage('invoices', invoices.filter(i => i.id !== id));
        saveStorage('invoiceItems', invoiceItems.filter(i => i.fee_invoice_id !== id));
      },
      nextReceiptNumber: async (year: string): Promise<number> => {
        const sequences = getStorage<any>('sequences');
        const row = sequences.find((s: any) => s.academic_year === year);
        if (!row) {
          sequences.push({ academic_year: year, last_number: 1 });
          saveStorage('sequences', sequences);
          return 1;
        }
        row.last_number += 1;
        saveStorage('sequences', sequences);
        return row.last_number;
      },
    },
    dashboard: {
      stats: async (year: string): Promise<any> => {
        const students = getStorage<Student>('students').filter(s => s.status === 'active');
        const invoices = getStorage<FeeInvoice>('invoices').filter(i => i.academic_year === year);

        const totalStudents = students.length;
        const paidStudents = new Set(invoices.filter(i => i.status === 'paid').map(i => i.student_id)).size;
        const partialStudents = new Set(invoices.filter(i => i.status === 'partial').map(i => i.student_id)).size;
        const overdueStudents = new Set(invoices.filter(i => i.status === 'overdue').map(i => i.student_id)).size;

        const totalCollected = invoices.reduce((sum, i) => sum + Number(i.paid_amount), 0);
        const totalPending = invoices.reduce((sum, i) => sum + Number(i.balance_due), 0);

        return {
          totalStudents, paidStudents, partialStudents, overdueStudents,
          totalCollected, totalPending, dueTodayCount: 0, dueIn7DaysCount: 0
        };
      },
    },
    reports: {
      collection: async (filters: any = {}): Promise<any[]> => {
        const invoices = getStorage<FeeInvoice>('invoices');
        const students = getStorage<Student>('students');
        const classes = getStorage<Class>('classes');
        const sections = getStorage<Section>('sections');

        return invoices.map(inv => {
          const student = students.find(s => s.id === inv.student_id);
          return {
            invoice_date: inv.invoice_date,
            receipt_number: inv.receipt_number,
            paid_amount: inv.paid_amount,
            net_amount: inv.net_amount,
            payment_mode: inv.payment_mode,
            status: inv.status,
            student_name: student?.name || '',
            admission_number: student?.admission_number || '',
            class_name: classes.find(c => c.id === student?.class_id)?.name || '',
            section_name: sections.find(s => s.id === student?.section_id)?.name || ''
          };
        });
      },
      pending: async (year: string): Promise<any[]> => {
        const invoices = getStorage<FeeInvoice>('invoices').filter(i => i.academic_year === year && i.status !== 'paid');
        const students = getStorage<Student>('students');
        const classes = getStorage<Class>('classes');
        const sections = getStorage<Section>('sections');

        return invoices.map(inv => {
          const student = students.find(s => s.id === inv.student_id);
          return {
            ...inv,
            student_name: student?.name || '',
            admission_number: student?.admission_number || '',
            parent_mobile: student?.parent_mobile || '',
            class_name: classes.find(c => c.id === student?.class_id)?.name || '',
            section_name: sections.find(s => s.id === student?.section_id)?.name || ''
          };
        });
      },
      monthlyTrend: async (year: string): Promise<any[]> => {
        const invoices = getStorage<FeeInvoice>('invoices').filter(i => i.academic_year === year);
        const trends: Record<string, { month: string, collected: number, pending: number, receipt_count: number }> = {};
        
        invoices.forEach(inv => {
          const date = new Date(inv.invoice_date);
          const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
          if (!trends[monthKey]) {
            trends[monthKey] = { month: monthKey, collected: 0, pending: 0, receipt_count: 0 };
          }
          trends[monthKey].collected += Number(inv.paid_amount);
          trends[monthKey].pending += Number(inv.balance_due);
          trends[monthKey].receipt_count += 1;
        });

        return Object.values(trends).sort((a, b) => a.month.localeCompare(b.month));
      },
      classWise: async (year: string): Promise<any[]> => {
        const invoices = getStorage<FeeInvoice>('invoices').filter(i => i.academic_year === year);
        const students = getStorage<Student>('students');
        const classes = getStorage<Class>('classes');
        
        const data: Record<number, { class_name: string, sort_order: number, student_count: number, total_billed: number, total_collected: number, total_pending: number, sids: Set<number> }> = {};

        classes.forEach(c => {
          data[c.id] = { class_name: c.name, sort_order: c.sort_order, student_count: 0, total_billed: 0, total_collected: 0, total_pending: 0, sids: new Set() };
        });

        invoices.forEach(inv => {
          const student = students.find(s => s.id === inv.student_id);
          if (student && student.class_id && data[student.class_id]) {
            const classData = data[student.class_id];
            classData.sids.add(student.id);
            classData.total_billed += Number(inv.net_amount);
            classData.total_collected += Number(inv.paid_amount);
            classData.total_pending += Number(inv.balance_due);
          }
        });

        return Object.values(data).map(d => ({
          ...d,
          student_count: d.sids.size
        })).sort((a, b) => a.sort_order - b.sort_order);
      },
    },
    reminders: {
      list: async () => [
        { id: 1, name: 'Fee Due Reminder', type: 'whatsapp', template_text: 'Dear {parent_name}, this is a reminder that the fee of ₹{amount} for {student_name} ({class}) is due on {due_date}. Please make the payment at the earliest. — {school_name}', is_active: 1 },
        { id: 2, name: 'Fee Overdue Alert', type: 'whatsapp', template_text: 'Dear {parent_name}, the fee of ₹{amount} for {student_name} ({class}) was due on {due_date} and is now overdue. Kindly clear the dues immediately. — {school_name}', is_active: 1 },
        { id: 3, name: 'Payment Confirmation', type: 'whatsapp', template_text: 'Dear {parent_name}, we confirm receipt of ₹{amount} towards fee for {student_name} ({class}). Receipt No: {receipt_number}. — {school_name}', is_active: 1 }
      ],
      update: async (id: number, data: any) => {},
      defaulters: async (year: string, filter: string) => {
        return [];
      }
    },
    backup: {
      create: async () => ({ success: true, path: 'Local_Browser_Backup.zip', filename: 'Local_Browser_Backup.zip' }),
      restore: async () => ({ success: true, manifest: { school_name: 'Browser School' } }),
      chooseDir: async () => 'BrowserBackupFolder',
      chooseFile: async () => 'BackupFile.zip',
      scheduleConfig: async () => ({ ok: true }),
      onAutoCompleted: () => {},
    },
    search: {
      getIndex: async () => []
    },
  };
}

export const api = typeof window !== 'undefined' && window.api ? window.api : createBrowserFallback();
