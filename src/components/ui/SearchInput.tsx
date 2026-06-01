import React from 'react';
import { Search, X } from 'lucide-react';

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  onClear?: () => void;
  size?: 'sm' | 'md' | 'lg';
  id?: string;
}

export function SearchInput({
  value,
  onChange,
  placeholder = 'Search...',
  className = '',
  onClear,
  size = 'md',
  id,
}: SearchInputProps) {
  const sizeClasses = {
    sm: 'py-1.5 pl-8 pr-3 text-xs',
    md: 'py-2 pl-9 pr-4 text-sm',
    lg: 'py-2.5 pl-10 pr-4 text-base',
  };
  const iconSize = { sm: 14, md: 16, lg: 18 }[size];

  return (
    <div className={`relative ${className}`}>
      <Search
        size={iconSize}
        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500 pointer-events-none"
      />
      <input
        id={id}
        type="text"
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full ${sizeClasses[size]} border border-gray-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors`}
      />
      {value && onClear && (
        <button
          onClick={onClear}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-gray-400 hover:text-gray-600 dark:hover:text-slate-300 rounded transition-colors"
          type="button"
        >
          <X size={iconSize - 2} />
        </button>
      )}
    </div>
  );
}
