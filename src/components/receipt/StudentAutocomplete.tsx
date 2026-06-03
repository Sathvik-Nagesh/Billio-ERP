import React, { useState, useEffect, useRef } from 'react';
import { Search, User, X } from 'lucide-react';
import { api } from '@/lib/api';
import type { Student } from '@/types';
import { useAppStore } from '@/stores/useAppStore';

interface Props {
  onSelect: (student: Student) => void;
  selectedStudent: Student | null;
  onClear: () => void;
}

export default function StudentAutocomplete({ onSelect, selectedStudent, onClear }: Props) {
  const { academicYear } = useAppStore();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Student[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Debounced search
  useEffect(() => {
    if (query.trim().length < 2) {
      const t = setTimeout(() => setResults([]), 0);
      return () => clearTimeout(t);
    }

    const timer = setTimeout(async () => {
      setIsLoading(true);
      try {
        const data = await api.students.list({ 
          search: query, 
          academicYear,
          status: 'active' 
        });
        setResults(data.slice(0, 8)); // limit to 8
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query, academicYear]);

  // Click outside to close
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (selectedStudent) {
    return (
      <div className="flex items-center justify-between bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-800 flex items-center justify-center shrink-0 overflow-hidden">
            {selectedStudent.photo ? (
              <img src={selectedStudent.photo} alt={selectedStudent.name} className="w-full h-full object-cover" />
            ) : (
              <User size={20} className="text-blue-600 dark:text-blue-400" />
            )}
          </div>
          <div>
            <p className="font-semibold text-gray-900 dark:text-white">{selectedStudent.name}</p>
            <p className="text-xs text-gray-500 dark:text-slate-400">
              Adm No: {selectedStudent.admission_number} | {selectedStudent.class_name} {selectedStudent.section_name}
            </p>
          </div>
        </div>
        <button 
          onClick={onClear}
          className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-full transition-colors"
        >
          <X size={18} />
        </button>
      </div>
    );
  }

  return (
    <div className="relative" ref={wrapperRef}>
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search size={18} className="text-gray-400" />
        </div>
        <input
          type="text"
          className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 dark:text-white"
          placeholder="Search student by name or admission no..."
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => { if (query.trim().length >= 2) setIsOpen(true); }}
        />
        {isLoading && (
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
            <div className="animate-spin rounded-full h-4 w-4 border-2 border-blue-500 border-t-transparent"></div>
          </div>
        )}
      </div>

      {isOpen && results.length > 0 && (
        <div className="absolute z-10 w-full mt-1 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg shadow-lg overflow-hidden max-h-60 overflow-y-auto custom-scrollbar">
          {results.map((student) => (
            <button
              key={student.id}
              className="w-full text-left px-4 py-3 hover:bg-gray-50 dark:hover:bg-slate-700 border-b border-gray-100 dark:border-slate-700 last:border-0 flex items-center gap-3 transition-colors"
              onClick={() => {
                onSelect(student);
                setIsOpen(false);
                setQuery('');
              }}
            >
              <div className="w-8 h-8 rounded-full bg-gray-100 dark:bg-slate-600 flex items-center justify-center shrink-0 overflow-hidden">
                {student.photo ? (
                  <img src={student.photo} alt={student.name} className="w-full h-full object-cover" />
                ) : (
                  <User size={16} className="text-gray-500 dark:text-gray-400" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-900 dark:text-white truncate">{student.name}</p>
                <div className="flex text-xs text-gray-500 dark:text-slate-400 gap-2 mt-0.5">
                  <span className="truncate w-24" title={student.admission_number}>{student.admission_number}</span>
                  <span className="text-gray-300 dark:text-slate-600">|</span>
                  <span className="truncate">{student.class_name} {student.section_name}</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
      
      {isOpen && query.trim().length >= 2 && !isLoading && results.length === 0 && (
        <div className="absolute z-10 w-full mt-1 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg shadow-lg p-4 text-center text-gray-500 dark:text-slate-400 text-sm">
          No students found matching "{query}"
        </div>
      )}
    </div>
  );
}
