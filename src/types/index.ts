// ─────────────────────────────────────────────────────────────────────────────
// Billio School Fee Management — Core Type Definitions
// ─────────────────────────────────────────────────────────────────────────────

// ─── Primitives ──────────────────────────────────────────────────────────────

export type Gender = 'Male' | 'Female' | 'Other';
export type StudentStatus = 'active' | 'inactive' | 'alumni';
export type ReceiptStatus = 'paid' | 'partial' | 'pending' | 'overdue';
export type PaymentMode = 'Cash' | 'Cheque' | 'UPI' | 'Bank Transfer' | 'DD' | 'Online';
export type TemplateId = 'modern' | 'traditional' | 'cbse';
export type ReceiptYearFormat = 'FY' | 'YYYY' | 'YY' | 'NONE';
export type ReminderType = 'whatsapp' | 'sms';

// ─── School Settings ─────────────────────────────────────────────────────────

export interface SchoolSettings {
  id: 1;
  name: string;
  logo: string | null;           // base64 data URL
  address: string;
  phone: string;
  email: string;
  principal_name: string;
  website: string;
  gstin: string;
  upi_id: string;
  signature: string | null;      // base64 data URL
  seal: string | null;           // base64 data URL
  id_card_settings: string;
  receipt_watermark_settings: string; // JSON string
  accent_color: string;          // hex color
  receipt_prefix: string;
  receipt_year_format: ReceiptYearFormat;
  receipt_separator: string;
  receipt_padding: number;
  receipt_start_number: number;
  admission_prefix: string;
  admission_year_format: ReceiptYearFormat;
  admission_padding: number;
  last_admission_number: number;
  bank_name: string;
  account_number: string;
  ifsc_code: string;
  branch: string;
  terms_conditions: string;
  academic_year: string;         // e.g. "2025-26"
  template_id: TemplateId;
  created_at: string;
  updated_at: string;
}

// ─── Classes & Sections ──────────────────────────────────────────────────────

export interface Class {
  id: number;
  name: string;
  sort_order: number;
}

export interface Section {
  id: number;
  name: string;
  sort_order: number;
}

// ─── Students ────────────────────────────────────────────────────────────────

export interface Student {
  id: number;
  name: string;
  admission_number: string;
  roll_number: string;
  class_id: number | null;
  section_id: number | null;
  academic_year: string;
  parent_name: string;
  parent_mobile: string;
  parent_whatsapp: string;
  parent_email: string;
  address: string;
  date_of_birth: string;
  gender: Gender | '';
  blood_group: string;
  secondary_contact: string;
  transport_required: 0 | 1;
  hostel_required: 0 | 1;
  photo: string | null;          // base64 data URL
  concession_amount: number;
  concession_reason: string;
  status: StudentStatus;
  created_at: string;
  updated_at: string;
  // Joined fields
  class_name?: string;
  section_name?: string;
}

export type StudentCreateInput = Omit<Student, 'id' | 'created_at' | 'updated_at'>;
export type StudentUpdateInput = Partial<StudentCreateInput>;

// ─── Fee Categories ──────────────────────────────────────────────────────────

export interface FeeCategory {
  id: number;
  name: string;
  description: string;
  is_active: 0 | 1;
  sort_order: number;
  created_at: string;
}

// ─── Fee Structures ──────────────────────────────────────────────────────────

export interface FeeStructure {
  id: number;
  class_id: number;
  fee_category_id: number;
  academic_year: string;
  amount: number;
  created_at: string;
  updated_at: string;
  // Joined fields
  class_name?: string;
  category_name?: string;
}

// ─── Installment Plans ───────────────────────────────────────────────────────

export interface InstallmentPlan {
  id: number;
  fee_structure_id: number;
  term_name: string;   // e.g. "Term 1", "Q1", "June"
  amount: number;
  due_date: string;
  sort_order: number;
}

export type InstallmentStatus = 'overdue' | 'due-today' | 'due-soon' | 'upcoming' | 'paid';

export interface InstallmentWithStatus extends InstallmentPlan {
  status: InstallmentStatus;
  daysUntilDue: number;
}

export interface StudentInstallment {
  id: number;
  student_id: number;
  fee_category_id: number | null;
  academic_year: string;
  term_name: string;
  gross_amount: number;
  concession_amount: number;
  net_amount: number;
  paid_amount: number;
  balance_due: number;
  due_date: string;
  status: 'pending' | 'partial' | 'paid' | 'overdue';
  created_at: string;
  updated_at: string;
  // Joined fields
  category_name?: string;
}

// ─── Fee Invoices ────────────────────────────────────────────────────────────

export interface FeeInvoice {
  id: number;
  student_id: number;
  academic_year: string;
  receipt_number: string;
  invoice_date: string;
  due_date: string;
  gross_amount: number;
  concession_amount: number;
  net_amount: number;
  paid_amount: number;
  balance_due: number;
  status: ReceiptStatus;
  payment_mode: PaymentMode;
  payment_reference: string;
  template_id: TemplateId;
  notes: string;
  created_at: string;
  updated_at: string;
  // Joined fields
  student_name?: string;
  admission_number?: string;
  parent_name?: string;
  parent_mobile?: string;
  parent_whatsapp?: string;
  class_name?: string;
  section_name?: string;
}

export interface FeeInvoiceItem {
  id: number;
  fee_invoice_id: number;
  fee_category_id: number | null;
  term_name: string;
  description: string;
  gross_amount: number;
  concession_amount: number;
  net_amount: number;
  // Joined fields
  category_name?: string;
}

// ─── Payment History ─────────────────────────────────────────────────────────

export interface PaymentRecord {
  id: number;
  fee_invoice_id: number;
  amount_paid: number;
  payment_date: string;
  payment_mode: PaymentMode;
  payment_reference: string;
  notes: string;
  created_at: string;
}

// ─── Reminder Templates ──────────────────────────────────────────────────────

export interface ReminderTemplate {
  id: number;
  name: string;
  type: ReminderType;
  template_text: string;
  is_active: 0 | 1;
}

// ─── Dashboard Stats ─────────────────────────────────────────────────────────

export interface DashboardStats {
  totalStudents: number;
  paidStudents: number;
  partialStudents: number;
  overdueStudents: number;
  totalCollected: number;
  totalPending: number;
  todayTotal: number;
  todayCash: number;
  todayUPI: number;
  todayBank: number;
  monthTotal: number;
  pendingStudentsToday: number;
}

// ─── Report Types ────────────────────────────────────────────────────────────

export interface MonthlyTrendData {
  month: string;  // "2025-06"
  collected: number;
  pending: number;
  receipt_count: number;
}

export interface ClassWiseData {
  class_name: string;
  sort_order: number;
  student_count: number;
  total_billed: number;
  total_collected: number;
  total_pending: number;
}

// ─── Receipt Template Props ───────────────────────────────────────────────────

export interface ReceiptTemplateProps {
  invoice: FeeInvoice;
  items: FeeInvoiceItem[];
  school: SchoolSettings;
  qrCodeDataUrl?: string;  // UPI QR code as data URL
  pageNumber?: number;
  totalPages?: number;
}

// ─── UI Helpers ──────────────────────────────────────────────────────────────

export interface SelectOption {
  value: string;
  label: string;
}

export interface FilterState {
  search: string;
  classId: number | null;
  sectionId: number | null;
  status: StudentStatus | 'all';
  academicYear: string;
}

// ─── Global Search ─────────────────────────────────────────────────────────────

export interface SearchIndexItem {
  type: 'student' | 'parent' | 'receipt' | 'class';
  id: string;
  title: string;
  subtitle: string;
  searchable: string;
  link: string;
}

// ─── window.api type augmentation ────────────────────────────────────────────
// This tells TypeScript about the preload-exposed API

declare global {
  interface Window {
    api: {
      app: {
        getVersion: () => Promise<string>;
        openExternal: (url: string) => Promise<void>;
        saveAsset: (fileName: string, base64Data: string) => Promise<string>;
        readAsset: (relPath: string) => Promise<string | null>;
      };
      updater: {
        check: () => Promise<{ status: string; message?: string }>;
        download: () => Promise<{ status: string; message?: string }>;
        install: () => Promise<void>;
        on: (event: string, callback: (...args: unknown[]) => void) => void;
        off: (event: string, callback: (...args: unknown[]) => void) => void;
      };
      school: {
        get: () => Promise<SchoolSettings>;
        update: (data: Partial<SchoolSettings>) => Promise<SchoolSettings>;
      };
      classes: {
        list: () => Promise<Class[]>;
        add: (name: string) => Promise<Class>;
        update: (id: number, name: string) => Promise<void>;
        delete: (id: number) => Promise<void>;
      };
      sections: {
        list: () => Promise<Section[]>;
        add: (name: string) => Promise<Section>;
        update: (id: number, name: string) => Promise<void>;
        delete: (id: number) => Promise<void>;
      };
      students: {
        list: (filters?: Partial<FilterState>) => Promise<Student[]>;
        get: (id: number) => Promise<Student>;
        create: (data: StudentCreateInput) => Promise<Student>;
        update: (id: number, data: StudentUpdateInput) => Promise<Student>;
        delete: (id: number) => Promise<void>;
      };
      feeCategories: {
        list: () => Promise<FeeCategory[]>;
        listAll: () => Promise<FeeCategory[]>;
        create: (data: Partial<FeeCategory>) => Promise<FeeCategory>;
        update: (id: number, data: Partial<FeeCategory>) => Promise<void>;
        delete: (id: number) => Promise<void>;
      };
      feeStructures: {
        list: (academicYear: string) => Promise<FeeStructure[]>;
        upsert: (classId: number, catId: number, year: string, amount: number) => Promise<FeeStructure>;
        delete: (id: number) => Promise<void>;
      };
      installments: {
        get: (feeStructureId: number) => Promise<InstallmentPlan[]>;
        set: (feeStructureId: number, installments: Partial<InstallmentPlan>[]) => Promise<void>;
      };
      studentInstallments: {
        generateForClass: (classId: number, academicYear: string) => Promise<number>;
        list: (studentId: number, academicYear: string) => Promise<StudentInstallment[]>;
      };
      invoices: {
        list: (filters?: Record<string, unknown>) => Promise<FeeInvoice[]>;
        get: (id: number) => Promise<FeeInvoice>;
        items: (id: number) => Promise<FeeInvoiceItem[]>;
        create: (invoice: Record<string, unknown>, items: Partial<FeeInvoiceItem>[]) => Promise<FeeInvoice>;
        updatePayment: (id: number, amount: number, mode: PaymentMode, ref: string) => Promise<FeeInvoice>;
        delete: (id: number) => Promise<void>;
        nextReceiptNumber: (year: string) => Promise<number>;
      };
      dashboard: {
        stats: (year: string) => Promise<DashboardStats>;
      };
      reports: {
        collection: (filters?: Record<string, unknown>) => Promise<FeeInvoice[]>;
        pending: (year: string) => Promise<FeeInvoice[]>;
        monthlyTrend: (year: string) => Promise<MonthlyTrendData[]>;
        classWise: (year: string) => Promise<ClassWiseData[]>;
      };
      reminders: {
        list: () => Promise<ReminderTemplate[]>;
        update: (id: number, data: Partial<ReminderTemplate>) => Promise<void>;
        defaulters: (year: string, filter: string) => Promise<any[]>;
      };
      backup: {
        create: (targetDir?: string) => Promise<{ success: boolean; path?: string; filename?: string; error?: string }>;
        restore: (zipPath: string) => Promise<{ success: boolean; manifest?: Record<string, unknown>; error?: string }>;
        chooseDir: () => Promise<string | null>;
        chooseFile: () => Promise<string | null>;
        scheduleConfig: (config: { enabled: boolean; intervalHours?: number; targetDir?: string }) => Promise<{ ok: boolean }>;
        onAutoCompleted: (callback: (data: { timestamp: string }) => void) => void;
      };
      search: {
        getIndex: () => Promise<SearchIndexItem[]>;
      };
    };
  }
}
