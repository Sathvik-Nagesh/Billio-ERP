import type { SchoolSettings } from '@/types';

export function generateAdmissionNumber(settings: SchoolSettings, sequenceNumber: number): string {
  const parts: string[] = [];

  // Prefix
  if (settings.admission_prefix) {
    parts.push(settings.admission_prefix);
  }

  // Year formatting
  if (settings.admission_year_format !== 'NONE' && settings.academic_year) {
    const [startYear, endYear] = settings.academic_year.split('-');
    
    if (settings.admission_year_format === 'FY' && startYear && endYear) {
      parts.push(`${startYear.slice(2)}${endYear}`);
    } else if (settings.admission_year_format === 'YYYY' && startYear) {
      parts.push(startYear);
    } else if (settings.admission_year_format === 'YY' && startYear) {
      parts.push(startYear.slice(2));
    }
  }

  // Sequence number
  const paddedNumber = String(sequenceNumber).padStart(settings.admission_padding || 4, '0');
  parts.push(paddedNumber);

  return parts.join(settings.receipt_separator || '-'); // Using same separator or dash
}

export function previewAdmissionNumber(settings: SchoolSettings): string {
  return generateAdmissionNumber(settings, (settings.last_admission_number || 0) + 1);
}
