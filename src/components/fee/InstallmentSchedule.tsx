import React from 'react';
import type { InstallmentPlan } from '@/types';
import { getInstallmentStatus } from '@/lib/utils/installments';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatINR } from '@/lib/utils/currency';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import { Check } from 'lucide-react';

interface Props {
  installments: InstallmentPlan[];
  selected: number[];
  onToggle: (id: number) => void;
  studentConcession: number;
  totalFee: number;
}

export default function InstallmentSchedule({ installments, selected, onToggle, studentConcession, totalFee }: Props) {
  if (!installments || installments.length === 0) return null;

  return (
    <div className="mt-3 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-lg overflow-hidden">
      <div className="bg-gray-50 dark:bg-slate-800 px-4 py-2 border-b border-gray-200 dark:border-slate-700 flex justify-between items-center">
        <h4 className="text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider">Installment Plan</h4>
      </div>
      <div className="divide-y divide-gray-100 dark:divide-slate-800">
        {installments.map((inst) => {
          const status = getInstallmentStatus(inst.due_date);
          const isSelected = selected.includes(inst.id);
          
          return (
            <div 
              key={inst.id}
              onClick={() => onToggle(inst.id)}
              className={cn(
                "flex items-center justify-between p-3 cursor-pointer transition-colors hover:bg-gray-50 dark:hover:bg-slate-800/50",
                isSelected ? "bg-blue-50/50 dark:bg-blue-900/10" : ""
              )}
            >
              <div className="flex items-center gap-3">
                <div className={cn(
                  "w-5 h-5 rounded border flex items-center justify-center transition-colors",
                  isSelected 
                    ? "bg-blue-600 border-blue-600 text-white" 
                    : "border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-800"
                )}>
                  {isSelected && <Check size={14} />}
                </div>
                <div>
                  <p className="font-medium text-gray-900 dark:text-white text-sm">{inst.term_name}</p>
                  <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
                    Due: {format(parseISO(inst.due_date), 'dd MMM yyyy')}
                  </p>
                </div>
              </div>
              
              <div className="flex items-center gap-4 text-right">
                <StatusBadge status={status} size="sm" />
                <p className="font-semibold text-gray-900 dark:text-white w-20">
                  {formatINR(inst.amount)}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
