import type { InstallmentStatus, FeeInvoiceItem } from '@/types';
import { differenceInDays, parseISO, startOfDay } from 'date-fns';

export function getDaysUntilDue(dueDateStr: string): number {
  if (!dueDateStr) return 999;
  const today = startOfDay(new Date());
  const dueDate = startOfDay(parseISO(dueDateStr));
  return differenceInDays(dueDate, today);
}

export function getInstallmentStatus(dueDateStr: string): InstallmentStatus {
  if (!dueDateStr) return 'upcoming';
  const days = getDaysUntilDue(dueDateStr);
  if (days < 0) return 'overdue';
  if (days === 0) return 'due-today';
  if (days <= 7) return 'due-soon';
  return 'upcoming';
}

export function applyConcessionToItems<T extends { gross_amount: number; net_amount: number; concession_amount: number; }>(items: T[], concessionAmount: number): T[] {
  if (concessionAmount <= 0 || items.length === 0) {
    return items.map(item => ({
      ...item,
      concession_amount: 0,
      net_amount: item.gross_amount
    }));
  }

  const totalGross = items.reduce((sum, item) => sum + item.gross_amount, 0);
  
  if (totalGross === 0) {
    return items.map(item => ({ ...item, concession_amount: 0, net_amount: 0 }));
  }

  let remainingConcession = concessionAmount;
  
  const mapped = items.map((item, index) => {
    // If it's the last item, assign all remaining concession to avoid rounding errors
    if (index === items.length - 1) {
      const concession = Math.min(remainingConcession, item.gross_amount);
      return {
        ...item,
        concession_amount: concession,
        net_amount: item.gross_amount - concession
      };
    }

    // Proportionally distribute
    const ratio = item.gross_amount / totalGross;
    const concession = Math.min(Math.round(concessionAmount * ratio), item.gross_amount);
    remainingConcession -= concession;

    return {
      ...item,
      concession_amount: concession,
      net_amount: item.gross_amount - concession
    };
  });

  return mapped;
}

export function formatWhatsAppReminder(templateText: string, vars: Record<string, string>): string {
  let result = templateText;
  for (const [key, value] of Object.entries(vars)) {
    result = result.replace(new RegExp(`{${key}}`, 'g'), value || '');
  }
  return result;
}
