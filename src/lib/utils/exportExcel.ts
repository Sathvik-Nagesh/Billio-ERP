import * as XLSX from 'xlsx';
import type { Student, FeeInvoice, ClassWiseData } from '@/types';
import { format } from 'date-fns';

function saveExcel(wb: XLSX.WorkBook, filename: string) {
  XLSX.writeFile(wb, filename);
}

export function exportStudentsToExcel(students: Student[], filename = 'Students_List.xlsx') {
  const data = students.map(s => ({
    'Admission No': s.admission_number,
    'Roll No': s.roll_number,
    'Student Name': s.name,
    'Class': s.class_name || '',
    'Section': s.section_name || '',
    'Gender': s.gender,
    'Date of Birth': s.date_of_birth,
    'Parent Name': s.parent_name,
    'Parent Mobile': s.parent_mobile,
    'Parent WhatsApp': s.parent_whatsapp,
    'Address': s.address,
    'Transport Required': s.transport_required ? 'Yes' : 'No',
    'Hostel Required': s.hostel_required ? 'Yes' : 'No',
    'Concession (₹)': s.concession_amount,
    'Status': s.status
  }));

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Students');
  saveExcel(wb, filename);
}

export function exportCollectionReport(rows: FeeInvoice[], filename = 'Collection_Report.xlsx') {
  const data = rows.map(r => ({
    'Date': r.invoice_date,
    'Receipt No': r.receipt_number,
    'Admission No': r.admission_number,
    'Student Name': r.student_name,
    'Class': r.class_name,
    'Section': r.section_name,
    'Net Amount (₹)': r.net_amount,
    'Paid Amount (₹)': r.paid_amount,
    'Balance (₹)': r.balance_due,
    'Status': r.status,
    'Payment Mode': r.payment_mode
  }));

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Collections');
  saveExcel(wb, filename);
}

export function exportPendingFees(rows: FeeInvoice[], filename = 'Pending_Fees.xlsx') {
  const data = rows.map(r => ({
    'Receipt No': r.receipt_number,
    'Date': r.invoice_date,
    'Admission No': r.admission_number,
    'Student Name': r.student_name,
    'Class': r.class_name,
    'Section': r.section_name,
    'Parent Mobile': r.parent_mobile || '',
    'Total Billed (₹)': r.net_amount,
    'Paid (₹)': r.paid_amount,
    'Balance Due (₹)': r.balance_due,
    'Status': r.status
  }));

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Pending Fees');
  saveExcel(wb, filename);
}

export function exportClassWiseReport(rows: ClassWiseData[], filename = 'Class_Wise_Report.xlsx') {
  const data = rows.map(r => ({
    'Class': r.class_name,
    'Total Students': r.student_count,
    'Total Billed (₹)': r.total_billed,
    'Total Collected (₹)': r.total_collected,
    'Total Pending (₹)': r.total_pending,
    'Collection %': r.total_billed > 0 ? ((r.total_collected / r.total_billed) * 100).toFixed(2) + '%' : '0%'
  }));

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Class Summary');
  saveExcel(wb, filename);
}
