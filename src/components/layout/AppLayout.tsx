import React, { useEffect } from 'react';
import Sidebar from './Sidebar';
import Header from './Header';
import GlobalSearchModal from '../shared/GlobalSearchModal';
import { useSearchStore } from '@/stores/useSearchStore';
import { DevDiagnosticsPanel, useDevDiagnostics } from '../shared/DevDiagnosticsPanel';

export function AppLayout({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Pre-warm the search index on app start so Ctrl+K is instant
    const store = useSearchStore.getState();
    if (!store.isReady && !store.isLoading) {
      store.initIndex();
    }
  }, []);

  const devDiagnostics = useDevDiagnostics();

  return (
    <div className="flex h-screen w-full bg-gray-50 dark:bg-slate-950 text-gray-900 dark:text-gray-100 overflow-hidden font-sans antialiased">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Header />
        <main className="flex-1 overflow-y-auto custom-scrollbar relative">
          {children}
        </main>
      </div>
      <GlobalSearchModal />
      <DevDiagnosticsPanel isOpen={devDiagnostics.isOpen} onClose={() => devDiagnostics.setIsOpen(false)} />
    </div>
  );
}
