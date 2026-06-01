import React from 'react';
import { cn } from '@/lib/utils';
import type { ReceiptStatus, StudentStatus, InstallmentStatus } from '@/types';

type AnyStatus = ReceiptStatus | StudentStatus | InstallmentStatus | 'all';

interface StatusBadgeProps {
  status: AnyStatus;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function StatusBadge({ status, size = 'sm', className }: StatusBadgeProps) {
  let colorClass = '';
  let label = status.charAt(0).toUpperCase() + status.slice(1);

  switch (status) {
    case 'paid':
    case 'active':
      colorClass = 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800';
      break;
    case 'partial':
    case 'due-soon':
      colorClass = 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 border-amber-200 dark:border-amber-800';
      if (status === 'due-soon') label = 'Due Soon';
      break;
    case 'pending':
    case 'upcoming':
      colorClass = 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 border-blue-200 dark:border-blue-800';
      break;
    case 'overdue':
    case 'due-today':
      colorClass = 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 border-red-200 dark:border-red-800';
      if (status === 'due-today') label = 'Due Today';
      break;
    case 'inactive':
      colorClass = 'bg-gray-100 text-gray-800 dark:bg-slate-800 dark:text-gray-400 border-gray-200 dark:border-slate-700';
      break;
    case 'alumni':
      colorClass = 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400 border-purple-200 dark:border-purple-800';
      break;
    default:
      colorClass = 'bg-gray-100 text-gray-800 dark:bg-slate-800 dark:text-gray-400 border-gray-200 dark:border-slate-700';
  }

  const sizeClass = {
    sm: 'text-[10px] px-2 py-0.5',
    md: 'text-xs px-2.5 py-1',
    lg: 'text-sm px-3 py-1.5'
  }[size];

  return (
    <span className={cn('inline-flex items-center font-medium rounded-full border', colorClass, sizeClass, className)}>
      {label}
    </span>
  );
}
