import React, { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { useAppStore } from '@/stores/useAppStore';
import { useSchoolStore } from '@/stores/useSchoolStore';
import {
  LayoutDashboard,
  Users,
  Layers,
  Receipt,
  FileText,
  BarChart2,
  CreditCard,
  Settings,
  ChevronLeft,
  ChevronRight,
  School,
  Shield,
  ShieldAlert,
  Building,
  MessageCircle
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';
import logoImage from '@/assets/logo.png';

export default function Sidebar() {
  const { sidebarCollapsed, setSidebarCollapsed, academicYear } = useAppStore();
  const { school } = useSchoolStore();
  const [lastBackup, setLastBackup] = useState<string | null>(null);

  useEffect(() => {
    const checkBackup = () => setLastBackup(localStorage.getItem('lastBackupDate'));
    checkBackup();
    window.addEventListener('backup_completed', checkBackup);
    return () => window.removeEventListener('backup_completed', checkBackup);
  }, []);

  const backupWarning = !lastBackup || (new Date().getTime() - new Date(lastBackup).getTime()) > 7 * 24 * 60 * 60 * 1000;

  const mainLinks = [
    { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/students', icon: Users, label: 'Students' },
    { to: '/fee-collection', icon: Receipt, label: 'Fee Collection' },
    { to: '/fee-history', icon: FileText, label: 'Fee History' },
  ];

  const setupLinks = [
    { to: '/settings', icon: Settings, label: 'School Profile' },
    { to: '/academic-setup', icon: Building, label: 'Academic Setup' },
    { to: '/fee-setup', icon: Layers, label: 'Fee Setup' },
  ];

  const toolLinks = [
    { to: '/reports', icon: BarChart2, label: 'Reports' },
    { to: '/id-cards', icon: CreditCard, label: 'ID Cards' },
    { to: '/reminders', icon: MessageCircle, label: 'Reminders' },
  ];

  return (
    <aside
      className={cn(
        "h-screen flex flex-col bg-[var(--color-sidebar)] text-[var(--color-sidebar-text)] transition-all duration-300 relative z-20 border-r border-[var(--color-border)]",
        sidebarCollapsed ? "w-20" : "w-64"
      )}
    >
      {/* Header */}
      <div className="h-16 flex items-center justify-center border-b border-[var(--color-border)] px-4">
        <div className={cn("flex items-center gap-3 font-bold text-[var(--color-text-primary)] transition-all", sidebarCollapsed ? "opacity-0 w-0 overflow-hidden" : "opacity-100 w-full")}>
          <div className="w-8 h-8 rounded shrink-0 overflow-hidden">
            <img src={logoImage} alt="Logo" className="w-full h-full object-contain" />
          </div>
          <div className="flex flex-col">
            <span className="text-lg tracking-wide leading-none">BILLIO</span>
            <span className="text-[10px] text-[var(--color-text-muted)] font-normal uppercase tracking-widest mt-1">School Edition</span>
          </div>
        </div>
        {sidebarCollapsed && (
          <div className="w-10 h-10 rounded flex items-center justify-center shrink-0 overflow-hidden">
            <img src={logoImage} alt="Logo" className="w-full h-full object-contain p-1" />
          </div>
        )}
      </div>

      {/* Collapse Toggle Button */}
      <button
        onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
        className="absolute -right-3 top-20 w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center shadow-md hover:bg-blue-500 z-50 border border-[var(--color-border)]"
      >
        {sidebarCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
      </button>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto py-6 px-3 flex flex-col gap-8 custom-scrollbar">
        
        {/* Main Section */}
        <div>
          {!sidebarCollapsed && <p className="px-3 mb-2 text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider">Main</p>}
          <nav className="flex flex-col gap-1">
            {mainLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors group relative",
                    isActive
                      ? "bg-blue-600 text-white font-medium shadow-md shadow-blue-900/20"
                      : "hover:bg-[var(--color-sidebar-item-active)] hover:text-[var(--color-sidebar-text-active)]"
                  )
                }
              >
                <link.icon size={20} className={cn("shrink-0", sidebarCollapsed ? "mx-auto" : "")} />
                {!sidebarCollapsed && <span>{link.label}</span>}
                
                {/* Tooltip for collapsed state */}
                {sidebarCollapsed && (
                  <div className="absolute left-full ml-4 px-2 py-1 bg-[var(--color-surface-tertiary)] text-[var(--color-text-primary)] text-xs rounded opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-50 border border-[var(--color-border)] shadow-xl">
                    {link.label}
                  </div>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Tools Section */}
        <div>
          {!sidebarCollapsed && <p className="px-3 mb-2 text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider">Tools</p>}
          <nav className="flex flex-col gap-1">
            {toolLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors group relative",
                    isActive
                      ? "bg-blue-600 text-white font-medium shadow-md shadow-blue-900/20"
                      : "hover:bg-[var(--color-sidebar-item-active)] hover:text-[var(--color-sidebar-text-active)]"
                  )
                }
              >
                <link.icon size={20} className={cn("shrink-0", sidebarCollapsed ? "mx-auto" : "")} />
                {!sidebarCollapsed && <span>{link.label}</span>}
                
                {/* Tooltip for collapsed state */}
                {sidebarCollapsed && (
                  <div className="absolute left-full ml-4 px-2 py-1 bg-[var(--color-surface-tertiary)] text-[var(--color-text-primary)] text-xs rounded opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-50 border border-[var(--color-border)] shadow-xl">
                    {link.label}
                  </div>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Setup Section */}
        <div>
          {!sidebarCollapsed && <p className="px-3 mb-2 text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider">Setup</p>}
          <nav className="flex flex-col gap-1">
            {setupLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors group relative",
                    isActive
                      ? "bg-blue-600 text-white font-medium shadow-md shadow-blue-900/20"
                      : "hover:bg-[var(--color-sidebar-item-active)] hover:text-[var(--color-sidebar-text-active)]"
                  )
                }
              >
                <link.icon size={20} className={cn("shrink-0", sidebarCollapsed ? "mx-auto" : "")} />
                {!sidebarCollapsed && <span>{link.label}</span>}
                
                {/* Tooltip for collapsed state */}
                {sidebarCollapsed && (
                  <div className="absolute left-full ml-4 px-2 py-1 bg-[var(--color-surface-tertiary)] text-[var(--color-text-primary)] text-xs rounded opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-50 border border-[var(--color-border)] shadow-xl">
                    {link.label}
                  </div>
                )}
              </NavLink>
            ))}
          </nav>
        </div>
      </div>

      {/* Footer / Status Area */}
      <div className="p-4 border-t border-[var(--color-border)]">
        <div className={cn(
          "bg-[var(--color-surface-secondary)] rounded-lg p-3 border border-[var(--color-border)] flex items-center justify-center",
          sidebarCollapsed ? "" : "flex-col items-start gap-1"
        )}>
          {sidebarCollapsed ? (
            <div className="text-xs font-bold text-blue-600 dark:text-blue-400 group relative">
              AY
              <div className="absolute left-full ml-4 px-2 py-1 bg-[var(--color-surface-tertiary)] text-[var(--color-text-primary)] text-xs rounded opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-50 border border-[var(--color-border)]">
                Academic Year: {academicYear}
              </div>
            </div>
          ) : (
            <>
              <p className="text-xs text-[var(--color-text-muted)] uppercase tracking-wider">Academic Year</p>
              <p className="text-sm font-semibold text-[var(--color-text-primary)]">{academicYear}</p>
              {school?.name && (
                <p className="text-xs text-[var(--color-text-secondary)] mt-2 truncate w-full" title={school.name}>
                  {school.name}
                </p>
              )}
            </>
          )}
        </div>
        
        {/* Data Shield Backup Monitor */}
        <div className={cn(
          "mt-3 rounded-lg p-2 border flex items-center transition-all",
          backupWarning 
            ? "bg-orange-50 dark:bg-orange-950/30 border-orange-200 dark:border-orange-800/50 text-orange-700 dark:text-orange-400" 
            : "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/50 text-emerald-700 dark:text-emerald-400",
          sidebarCollapsed ? "justify-center" : "gap-3 px-3"
        )}>
          <div className="shrink-0 relative group">
            {backupWarning ? <ShieldAlert size={18} /> : <Shield size={18} />}
            {sidebarCollapsed && (
              <div className="absolute left-full ml-4 px-2 py-1 bg-[var(--color-surface-tertiary)] text-[var(--color-text-primary)] text-xs rounded opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-50 border border-[var(--color-border)]">
                {backupWarning ? 'Backup Overdue (7+ days)' : 'Database Protected'}
              </div>
            )}
          </div>
          {!sidebarCollapsed && (
            <div className="flex-1 min-w-0 overflow-hidden">
              <p className="text-[10px] uppercase font-bold tracking-wider opacity-80 mb-0.5">Data Shield</p>
              <p className="text-xs truncate font-medium">
                {lastBackup ? formatDistanceToNow(new Date(lastBackup), { addSuffix: true }) : 'Never backed up'}
              </p>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
