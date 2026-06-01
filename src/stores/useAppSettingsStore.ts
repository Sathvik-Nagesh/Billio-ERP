import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AppSettingsState {
  dateFormat: string;
  setDateFormat: (format: string) => void;
}

export const useAppSettingsStore = create<AppSettingsState>()(
  persist(
    (set) => ({
      dateFormat: 'dd-MM-yyyy',
      setDateFormat: (format) => set({ dateFormat: format }),
    }),
    {
      name: 'billio-app-settings',
    }
  )
);
