import React from 'react';
import { BadgePercent } from 'lucide-react';
import { formatINR } from '@/lib/utils/currency';
import { cn } from '@/lib/utils';

interface Props {
  amount: number;
  reason?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export default function ConcessionBadge({ amount, reason, size = 'md', className }: Props) {
  if (!amount || amount <= 0) return null;

  const sizeClasses = {
    sm: 'text-[10px] px-1.5 py-0.5 gap-1',
    md: 'text-xs px-2 py-1 gap-1.5',
    lg: 'text-sm px-3 py-1.5 gap-2'
  };

  const iconSizes = {
    sm: 10,
    md: 12,
    lg: 14
  };

  return (
    <div 
      className={cn(
        "inline-flex items-center font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800/50",
        sizeClasses[size],
        className
      )}
      title={reason || 'Scholarship / Concession'}
    >
      <BadgePercent size={iconSizes[size]} className="shrink-0" />
      <span>Concession: {formatINR(amount)}</span>
    </div>
  );
}
