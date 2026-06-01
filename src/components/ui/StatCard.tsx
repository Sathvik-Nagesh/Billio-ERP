import React from 'react';
import { cn } from '@/lib/utils';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  color?: 'blue' | 'green' | 'yellow' | 'red' | 'purple' | 'slate';
  trend?: { value: number; label: string };
  className?: string;
}

const colorMap = {
  blue: 'bg-blue-50 text-blue-600 border-blue-100 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800',
  green: 'bg-emerald-50 text-emerald-600 border-emerald-100 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800',
  yellow: 'bg-amber-50 text-amber-600 border-amber-100 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800',
  red: 'bg-red-50 text-red-600 border-red-100 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800',
  purple: 'bg-purple-50 text-purple-600 border-purple-100 dark:bg-purple-900/20 dark:text-purple-400 dark:border-purple-800',
  slate: 'bg-slate-50 text-slate-600 border-slate-100 dark:bg-slate-800/50 dark:text-slate-400 dark:border-slate-700',
};

export function StatCard({ title, value, subtitle, icon, color = 'blue', trend, className }: StatCardProps) {
  const isPositive = trend && trend.value >= 0;
  
  return (
    <div className={cn(
      "bg-white dark:bg-slate-900 rounded-xl p-5 border border-gray-100 dark:border-slate-800 shadow-sm flex flex-col relative overflow-hidden group transition-all hover:shadow-md",
      className
    )}>
      <div className="flex justify-between items-start mb-4">
        <h3 className="text-sm font-medium text-gray-500 dark:text-slate-400 uppercase tracking-wider">{title}</h3>
        <div className={cn("p-2 rounded-lg border", colorMap[color])}>
          {icon}
        </div>
      </div>
      
      <div className="mt-auto">
        <p className="text-3xl font-bold text-gray-900 dark:text-white tracking-tight">{value}</p>
        
        <div className="flex items-center gap-2 mt-2">
          {trend && (
            <div className={cn(
              "flex items-center gap-1 text-xs font-semibold px-1.5 py-0.5 rounded",
              isPositive 
                ? "text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-900/20" 
                : "text-red-600 bg-red-50 dark:text-red-400 dark:bg-red-900/20"
            )}>
              {isPositive ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
              {Math.abs(trend.value)}%
            </div>
          )}
          
          {(subtitle || (trend && trend.label)) && (
            <p className="text-xs text-gray-500 dark:text-slate-400 truncate">
              {trend?.label || subtitle}
            </p>
          )}
        </div>
      </div>
      
      {/* Decorative gradient glow on hover */}
      <div className={cn(
        "absolute -right-6 -bottom-6 w-24 h-24 rounded-full opacity-0 group-hover:opacity-10 transition-opacity blur-2xl pointer-events-none",
        color === 'blue' && 'bg-blue-500',
        color === 'green' && 'bg-emerald-500',
        color === 'yellow' && 'bg-amber-500',
        color === 'red' && 'bg-red-500',
        color === 'purple' && 'bg-purple-500',
      )} />
    </div>
  );
}
