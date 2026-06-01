import { create } from 'zustand';
import type { SchoolSettings } from '@/types';
import { api } from '@/lib/api';

interface SchoolStore {
  school: SchoolSettings | null;
  isLoaded: boolean;
  loadSchool: () => Promise<void>;
  updateSchool: (data: Partial<SchoolSettings>) => Promise<SchoolSettings>;
}

export const useSchoolStore = create<SchoolStore>((set, get) => ({
  school: null,
  isLoaded: false,
  loadSchool: async () => {
    try {
      const data = await api.school.get();
      if (data) set({ school: data, isLoaded: true });
    } catch (err) {
      console.error('Failed to load school settings', err);
    }
  },
  updateSchool: async (data) => {
    try {
      const updated = await api.school.update(data);
      set({ school: updated });
      return updated;
    } catch (err) {
      console.error('Failed to update school settings', err);
      throw err;
    }
  },
}));
