import type { SchoolSettings } from '@/types';

export function generateReceiptNumber(settings: SchoolSettings, sequenceNumber: number): string {
  const parts: string[] = [];

  // Prefix
  if (settings.receipt_prefix) {
    parts.push(settings.receipt_prefix);
  }

  // Year formatting
  if (settings.receipt_year_format !== 'NONE' && settings.academic_year) {
    const [startYear, endYear] = settings.academic_year.split('-');
    
    if (settings.receipt_year_format === 'FY' && startYear && endYear) {
      parts.push(`${startYear.slice(2)}${endYear}`);
    } else if (settings.receipt_year_format === 'YYYY' && startYear) {
      parts.push(startYear);
    } else if (settings.receipt_year_format === 'YY' && startYear) {
      parts.push(startYear.slice(2));
    }
  }

  // Sequence number
  const paddedNumber = String(sequenceNumber).padStart(settings.receipt_padding, '0');
  parts.push(paddedNumber);

  return parts.join(settings.receipt_separator || '');
}

export function previewReceiptNumber(settings: SchoolSettings): string {
  return generateReceiptNumber(settings, settings.receipt_start_number);
}
