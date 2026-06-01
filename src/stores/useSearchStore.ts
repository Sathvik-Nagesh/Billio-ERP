import { create } from 'zustand';
import Fuse from 'fuse.js';
import { api } from '@/lib/api';
import type { SearchIndexItem } from '@/types';

interface SearchState {
  isOpen: boolean;
  isReady: boolean;
  isLoading: boolean;
  index: SearchIndexItem[];
  recentSearches: SearchIndexItem[];
  fuse: Fuse<SearchIndexItem> | null;
  
  // Actions
  open: () => void;
  close: () => void;
  toggle: () => void;
  initIndex: () => Promise<void>;
  search: (query: string) => SearchIndexItem[];
  addRecentSearch: (item: SearchIndexItem) => void;
  clearRecentSearches: () => void;
}

// Persist recent searches to localStorage manually
const loadRecentSearches = (): SearchIndexItem[] => {
  try {
    const stored = localStorage.getItem('billio_recent_searches');
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
};

const saveRecentSearches = (items: SearchIndexItem[]) => {
  try {
    localStorage.setItem('billio_recent_searches', JSON.stringify(items));
  } catch {}
};

export const useSearchStore = create<SearchState>((set, get) => ({
  isOpen: false,
  isReady: false,
  isLoading: false,
  index: [],
  recentSearches: loadRecentSearches(),
  fuse: null,

  open: () => {
    set({ isOpen: true });
    // Initialize index if not already ready
    if (!get().isReady && !get().isLoading) {
      get().initIndex();
    }
  },

  close: () => set({ isOpen: false }),

  toggle: () => {
    const willOpen = !get().isOpen;
    set({ isOpen: willOpen });
    if (willOpen && !get().isReady && !get().isLoading) {
      get().initIndex();
    }
  },

  initIndex: async () => {
    set({ isLoading: true });
    try {
      // IPC call to SQLite to build unified search index
      const data = await api.search.getIndex();
      
      const fuse = new Fuse(data, {
        keys: ['searchable'],
        threshold: 0.4,       // Fuzzy matching threshold
        distance: 100,
        ignoreLocation: true, // Find match anywhere in string
        includeMatches: true  // For highlighting
      });

      set({ index: data, fuse, isReady: true, isLoading: false });
    } catch (error) {
      console.error('Failed to initialize search index:', error);
      set({ isLoading: false });
    }
  },

  search: (query: string) => {
    const { fuse } = get();
    if (!fuse || !query.trim()) return [];
    
    // Fuse.js returns { item, matches, score, refIndex }
    // We'll just return the matched items for the UI
    const results = fuse.search(query, { limit: 50 });
    return results.map(r => r.item);
  },

  addRecentSearch: (item: SearchIndexItem) => {
    const current = get().recentSearches;
    // Remove if exists to push to top
    const filtered = current.filter(r => r.id !== item.id || r.type !== item.type);
    const updated = [item, ...filtered].slice(0, 10); // Keep last 10
    saveRecentSearches(updated);
    set({ recentSearches: updated });
  },

  clearRecentSearches: () => {
    saveRecentSearches([]);
    set({ recentSearches: [] });
  }
}));
