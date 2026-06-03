import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSearchStore } from '@/stores/useSearchStore';
import { Search, X, User, Users, FileText, LayoutGrid, ArrowRight, Loader2, Clock } from 'lucide-react';
import type { SearchIndexItem } from '@/types';

export default function GlobalSearchModal() {
  const navigate = useNavigate();
  const { isOpen, close, toggle, isLoading, isReady, search, recentSearches, addRecentSearch, clearRecentSearches } = useSearchStore();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchIndexItem[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // Global Ctrl+K listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        toggle();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggle]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      const t = setTimeout(() => {
        setQuery('');
        setResults([]);
        setSelectedIndex(0);
        inputRef.current?.focus();
      }, 50);
      return () => clearTimeout(t);
    }
  }, [isOpen]);

  // Handle Search with Debounce
  useEffect(() => {
    if (!query.trim()) {
      const t = setTimeout(() => setResults([]), 0);
      return () => clearTimeout(t);
    }
    const timer = setTimeout(() => {
      const res = search(query);
      setResults(res);
      setSelectedIndex(0);
    }, 200);
    return () => clearTimeout(timer);
  }, [query, search]);

  const handleSelect = (item: SearchIndexItem) => {
    addRecentSearch(item);
    close();
    navigate(item.link);
  };

  // Keyboard navigation inside modal
  useEffect(() => {
    if (!isOpen) return;

    const handleNavigation = (e: KeyboardEvent) => {
      const items = query.trim() ? results : recentSearches;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex(prev => (prev < items.length - 1 ? prev + 1 : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex(prev => (prev > 0 ? prev - 1 : Math.max(0, items.length - 1)));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (items.length > 0 && items[selectedIndex]) {
          handleSelect(items[selectedIndex]);
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        close();
      }
    };

    window.addEventListener('keydown', handleNavigation);
    return () => window.removeEventListener('keydown', handleNavigation);
  }, [isOpen, query, results, recentSearches, selectedIndex, close, navigate, addRecentSearch]);

  if (!isOpen) return null;

  const displayItems = query.trim() ? results : recentSearches;

  const getIcon = (type: string) => {
    switch (type) {
      case 'student': return <User size={18} className="text-blue-500" />;
      case 'parent': return <Users size={18} className="text-purple-500" />;
      case 'receipt': return <FileText size={18} className="text-emerald-500" />;
      case 'class': return <LayoutGrid size={18} className="text-orange-500" />;
      default: return <Search size={18} className="text-gray-400" />;
    }
  };

  const getCategoryTitle = (type: string) => {
    switch (type) {
      case 'student': return 'Student';
      case 'parent': return 'Parent';
      case 'receipt': return 'Receipt';
      case 'class': return 'Class';
      default: return 'Result';
    }
  };

  const typeColors: Record<string, string> = {
    student: 'bg-blue-50 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300',
    parent: 'bg-purple-50 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300',
    receipt: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
    class: 'bg-orange-50 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-20 px-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={close}
    >
      <div
        className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl overflow-hidden border border-gray-200 dark:border-slate-700 flex flex-col max-h-[80vh] animate-in slide-in-from-top-2 duration-200"
        onClick={e => e.stopPropagation()}
      >
        {/* Search Input Header */}
        <div className="relative flex items-center px-4 py-3.5 border-b border-gray-100 dark:border-slate-800">
          {isLoading ? (
            <Loader2 size={20} className="text-blue-500 animate-spin ml-1 shrink-0" />
          ) : (
            <Search size={20} className="text-gray-400 dark:text-slate-500 ml-1 shrink-0" />
          )}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={isLoading && !isReady ? 'Initializing search...' : 'Search students, receipts, parents, admission numbers...'}
            className="flex-1 bg-transparent border-none focus:ring-0 text-base px-3 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-slate-500 outline-none"
          />
          <button
            onClick={close}
            className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-slate-300 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        {/* Results Area */}
        <div className="flex-1 overflow-y-auto p-2">

          {/* Loading state */}
          {isLoading && query.trim() && (
            <div className="py-10 text-center">
              <Loader2 size={32} className="mx-auto mb-3 text-blue-500 animate-spin opacity-60" />
              <p className="text-sm text-gray-500 dark:text-slate-400">Searching...</p>
            </div>
          )}

          {/* Initializing state — index not ready yet */}
          {isLoading && !query.trim() && (
            <div className="py-8 text-center">
              <Loader2 size={28} className="mx-auto mb-3 text-blue-400 animate-spin opacity-40" />
              <p className="text-sm text-gray-400 dark:text-slate-500">Building search index...</p>
            </div>
          )}

          {/* Recent Searches */}
          {!isLoading && !query.trim() && recentSearches.length > 0 && (
            <div className="px-2 pt-2 pb-1">
              <div className="flex items-center justify-between mb-2 px-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-400 dark:text-slate-500 uppercase tracking-wider">
                  <Clock size={12} />
                  Recent Searches
                </div>
                <button onClick={clearRecentSearches} className="text-xs text-blue-600 dark:text-blue-400 hover:underline">Clear</button>
              </div>
            </div>
          )}

          {/* Empty — no query, no recents */}
          {!isLoading && !query.trim() && recentSearches.length === 0 && (
            <div className="py-12 text-center">
              <Search size={36} className="mx-auto mb-3 text-gray-200 dark:text-slate-700" />
              <p className="text-sm font-medium text-gray-500 dark:text-slate-400">Start typing to search</p>
              <p className="text-xs text-gray-400 dark:text-slate-500 mt-1">Search students, parents, receipts, and classes</p>
            </div>
          )}

          {/* No results — only show when ready and query has text */}
          {isReady && !isLoading && query.trim() && results.length === 0 && (
            <div className="py-12 text-center">
              <Search size={36} className="mx-auto mb-3 text-gray-200 dark:text-slate-700" />
              <p className="text-sm font-medium text-gray-900 dark:text-white mb-1">No results for &ldquo;{query}&rdquo;</p>
              <p className="text-xs text-gray-400 dark:text-slate-500">Try admission number, phone number, or class name</p>
            </div>
          )}

          {/* Results list */}
          {!isLoading && displayItems.length > 0 && (
            <div className="space-y-0.5 p-1">
              {displayItems.map((item, index) => {
                const isSelected = index === selectedIndex;
                return (
                  <div
                    key={`${item.type}-${item.id}`}
                    onClick={() => handleSelect(item)}
                    onMouseEnter={() => setSelectedIndex(index)}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-blue-50 dark:bg-blue-500/10 border border-blue-100 dark:border-blue-500/20'
                        : 'hover:bg-gray-50 dark:hover:bg-slate-800/60 border border-transparent'
                    }`}
                  >
                    <div className={`p-1.5 rounded-lg shrink-0 ${
                      isSelected ? 'bg-white dark:bg-slate-800 shadow-sm' : 'bg-gray-100 dark:bg-slate-800'
                    }`}>
                      {getIcon(item.type)}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                          {item.title}
                        </span>
                        <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full shrink-0 ${
                          typeColors[item.type] || 'bg-gray-100 text-gray-500 dark:bg-slate-800 dark:text-slate-400'
                        }`}>
                          {getCategoryTitle(item.type)}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 dark:text-slate-400 truncate mt-0.5">
                        {item.subtitle}
                      </p>
                    </div>

                    {isSelected && (
                      <div className="shrink-0 text-blue-600 dark:text-blue-400 flex items-center text-xs font-medium gap-1">
                        Open <ArrowRight size={13} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="px-4 py-2.5 bg-gray-50 dark:bg-slate-900/60 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between text-xs text-gray-400 dark:text-slate-500">
          <div className="flex gap-4">
            <span className="flex items-center gap-1">
              <kbd className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 px-1.5 py-0.5 rounded font-sans text-[10px] shadow-sm">↑</kbd>
              <kbd className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 px-1.5 py-0.5 rounded font-sans text-[10px] shadow-sm">↓</kbd>
              Navigate
            </span>
            <span className="flex items-center gap-1">
              <kbd className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 px-1.5 py-0.5 rounded font-sans text-[10px] shadow-sm">↵</kbd>
              Select
            </span>
            <span className="flex items-center gap-1">
              <kbd className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 px-1.5 py-0.5 rounded font-sans text-[10px] shadow-sm">esc</kbd>
              Close
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {isReady && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>}
            <span>Billio Search</span>
          </div>
        </div>
      </div>
    </div>
  );
}
