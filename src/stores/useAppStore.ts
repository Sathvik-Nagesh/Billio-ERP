import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AppState {
  sidebarCollapsed: boolean;
  academicYear: string;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setAcademicYear: (year: string) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      academicYear: '2025-26', // Will be overridden by school settings later, but good default
      setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
      setAcademicYear: (year) => set({ academicYear: year }),
    }),
    {
      name: 'billio-app-state',
    }
  )
);
