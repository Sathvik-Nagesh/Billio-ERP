import React, { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { Database, Users, FileText, Search, HardDrive, Clock, ChevronDown, ChevronUp, X, Activity } from 'lucide-react';

interface DiagnosticsData {
  studentCount: number;
  receiptCount: number;
  searchIndexSize: number;
  lastBackupDate: string | null;
  academicYear: string;
  appVersion: string;
}

interface DevDiagnosticsPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Developer Diagnostics Panel — hidden panel for troubleshooting.
 * Accessible via Ctrl+Shift+D.
 */
export function DevDiagnosticsPanel({ isOpen, onClose }: DevDiagnosticsPanelProps) {
  const [data, setData] = useState<DiagnosticsData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [dbPath, setDbPath] = useState<string>('');

  const loadDiagnostics = async () => {
    setIsLoading(true);
    try {
      const [students, invoices, version] = await Promise.all([
        api.students.list({}),
        api.invoices.list({}),
        window.api?.app?.getVersion?.() || 'N/A',
      ]);

      // Try to get search index size
      let searchIndexSize = 0;
      try {
        const idx = await api.search.getIndex();
        searchIndexSize = idx.length;
      } catch (e) {
        // Ignore missing search index
      }

      setData({
        studentCount: students.length,
        receiptCount: invoices.length,
        searchIndexSize,
        lastBackupDate: localStorage.getItem('lastBackupDate'),
        academicYear: localStorage.getItem('billio_academic_year') || 'N/A',
        appVersion: version,
      });
    } catch (err) {
      console.error('Diagnostics load failed', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    loadDiagnostics();
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[100] w-80 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl text-white overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-slate-800 border-b border-slate-700">
        <div className="flex items-center gap-2">
          <Activity size={15} className="text-green-400 animate-pulse" />
          <span className="text-sm font-bold text-white font-mono">Developer Diagnostics</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={loadDiagnostics}
            disabled={isLoading}
            className="text-xs px-2 py-1 bg-slate-700 rounded hover:bg-slate-600 transition-colors text-slate-300"
          >
            {isLoading ? '...' : 'Refresh'}
          </button>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-white transition-colors rounded"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 space-y-3 font-mono text-xs">
        {isLoading ? (
          <div className="text-center py-4 text-slate-400">Loading diagnostics...</div>
        ) : data ? (
          <>
            <DiagRow icon={<Users size={13} className="text-blue-400" />} label="Students" value={data.studentCount.toString()} />
            <DiagRow icon={<FileText size={13} className="text-emerald-400" />} label="Receipts" value={data.receiptCount.toString()} />
            <DiagRow icon={<Search size={13} className="text-purple-400" />} label="Search Index" value={`${data.searchIndexSize} records`} />
            <DiagRow icon={<Clock size={13} className="text-amber-400" />} label="Last Backup" value={data.lastBackupDate ? new Date(data.lastBackupDate).toLocaleDateString() : 'Never'} urgent={!data.lastBackupDate} />
            <DiagRow icon={<Activity size={13} className="text-sky-400" />} label="App Version" value={`v${data.appVersion}`} />
            <DiagRow icon={<Database size={13} className="text-rose-400" />} label="Academic Year" value={data.academicYear} />

            {/* Performance hints */}
            <div className="pt-2 border-t border-slate-700">
              <p className="text-slate-400 mb-2 uppercase tracking-wider text-[10px]">Performance</p>
              <div className="space-y-1">
                <PerfBar label="Students" value={Math.min(100, (data.studentCount / 5000) * 100)} />
                <PerfBar label="Receipts" value={Math.min(100, (data.receiptCount / 50000) * 100)} />
              </div>
            </div>

            {/* Memory */}
            <div className="pt-2 border-t border-slate-700 text-slate-500 text-[10px]">
              <p>Press <kbd className="bg-slate-700 px-1 rounded">Ctrl+Shift+D</kbd> to toggle</p>
            </div>
          </>
        ) : (
          <div className="text-center py-4 text-slate-400">Failed to load diagnostics</div>
        )}
      </div>
    </div>
  );
}

function DiagRow({ icon, label, value, urgent }: { icon: React.ReactNode; label: string; value: string; urgent?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2 text-slate-400">
        {icon}
        <span>{label}</span>
      </div>
      <span className={`font-bold ${urgent ? 'text-red-400' : 'text-white'}`}>{value}</span>
    </div>
  );
}

function PerfBar({ label, value }: { label: string; value: number }) {
  const color = value < 50 ? 'bg-emerald-500' : value < 80 ? 'bg-amber-500' : 'bg-red-500';
  return (
    <div>
      <div className="flex justify-between mb-0.5 text-[10px] text-slate-400">
        <span>{label}</span>
        <span>{Math.round(value)}%</span>
      </div>
      <div className="w-full h-1 bg-slate-700 rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

/**
 * Hook to enable the diagnostics panel with Ctrl+Shift+D
 */
export function useDevDiagnostics() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key === 'D') {
        e.preventDefault();
        setIsOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  return { isOpen, setIsOpen };
}
