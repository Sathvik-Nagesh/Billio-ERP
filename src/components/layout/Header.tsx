import React from 'react';
import { useLocation } from 'react-router-dom';
import { useThemeStore } from '@/stores/useThemeStore';
import { useAppStore } from '@/stores/useAppStore';
import { useSearchStore } from '@/stores/useSearchStore';
import { Moon, Sun, Calendar, Search } from 'lucide-react';
import { Button } from '@/components/ui';

export default function Header() {
  const { mode, toggleMode } = useThemeStore();
  const { academicYear, setAcademicYear } = useAppStore();
  const { open } = useSearchStore();
  const location = useLocation();

  // Map routes to titles
  const getPageTitle = () => {
    const path = location.pathname;
    if (path === '/') return 'Dashboard';
    if (path === '/students') return 'Students Directory';
    if (path.startsWith('/students/new')) return 'Add New Student';
    if (path.startsWith('/students/edit')) return 'Edit Student';
    if (path.startsWith('/students/')) return 'Student Profile';
    if (path === '/fee-structure') return 'Fee Structure';
    if (path === '/fee-collection') return 'Fee Collection';
    if (path === '/fee-collection/bulk') return 'Bulk Fee Collection';
    if (path === '/fee-history') return 'Fee Receipt History';
    if (path === '/reports') return 'Financial Reports';
    if (path === '/id-cards') return 'ID Card Generator';
    if (path === '/settings') return 'School Settings';
    return 'Billio';
  };

  return (
    <header className="h-16 bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-slate-800 flex items-center justify-between px-6 z-10 shrink-0 shadow-sm transition-colors">
      <h1 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">
        {getPageTitle()}
      </h1>

      <div className="flex items-center gap-4">
        
        {/* Global Search Trigger */}
        <button 
          onClick={open}
          className="flex items-center gap-3 px-3 py-1.5 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-500 dark:text-slate-400 rounded-full transition-colors border border-transparent dark:border-slate-700 group"
        >
          <Search size={16} className="group-hover:text-blue-500 transition-colors" />
          <span className="text-sm font-medium mr-2">Search...</span>
          <div className="hidden sm:flex items-center gap-1 text-[10px] font-semibold bg-white dark:bg-slate-900 px-1.5 py-0.5 rounded border border-gray-200 dark:border-slate-700">
            <span className="text-xs font-sans">⌘</span>K
          </div>
        </button>

        {/* Academic Year Selector */}
        <div className="flex items-center gap-2 bg-gray-100 dark:bg-slate-800 rounded-full px-4 py-1.5 border border-gray-200 dark:border-slate-700">
          <Calendar size={16} className="text-gray-500 dark:text-slate-400" />
          <span className="text-sm font-medium text-gray-600 dark:text-slate-300">AY</span>
          <select 
            value={academicYear}
            onChange={(e) => setAcademicYear(e.target.value)}
            className="bg-transparent text-sm font-bold text-gray-900 dark:text-white focus:outline-none cursor-pointer"
          >
            <option value="2023-24">2023-24</option>
            <option value="2024-25">2024-25</option>
            <option value="2025-26">2025-26</option>
            <option value="2026-27">2026-27</option>
            <option value="2027-28">2027-28</option>
          </select>
        </div>

        {/* Theme Toggle */}
        <button onClick={toggleMode} className="p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-full transition-colors">
          {mode === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
        </button>
      </div>
    </header>
  );
}
