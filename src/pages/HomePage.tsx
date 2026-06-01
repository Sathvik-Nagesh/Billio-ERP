import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '@/stores/useAppStore';
import { useSchoolStore } from '@/stores/useSchoolStore';
import { useThemeStore } from '@/stores/useThemeStore';
import { api } from '@/lib/api';
import type { DashboardStats, MonthlyTrendData, ClassWiseData, FeeInvoice } from '@/types';
import { StatCard } from '@/components/ui/StatCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatINR } from '@/lib/utils/currency';
import { format } from 'date-fns';
import {
  Users,
  UserCheck,
  UserMinus,
  AlertCircle,
  IndianRupee,
  TrendingUp,
  Receipt,
  Plus
} from 'lucide-react';
import { Button } from '@/components/ui';

// (charts skipped in POS dashboard, but we keep imports if needed or remove them to keep clean)
import { CreditCard, Smartphone, Building, Search, UserPlus, FileText, IdCard, Bell } from 'lucide-react';

export default function HomePage() {
  const { academicYear } = useAppStore();
  const { school } = useSchoolStore();
  const { mode } = useThemeStore();
  const navigate = useNavigate();

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentReceipts, setRecentReceipts] = useState<FeeInvoice[]>([]);
  const [setupStats, setSetupStats] = useState({ classes: 0, sections: 0, feeHeads: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    async function loadDashboard() {
      setIsLoading(true);
      try {
        const [statsData, receiptsData, cls, sec, cats] = await Promise.all([
          api.dashboard.stats(academicYear),
          api.invoices.list({ academicYear, limit: 10 }),
          api.classes.list(),
          api.sections.list(),
          api.feeCategories.list()
        ]);
        setStats(statsData);
        setRecentReceipts(receiptsData);
        setSetupStats({ classes: cls.length, sections: sec.length, feeHeads: cats.length });
      } catch (err) {
        console.error('Failed to load dashboard', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadDashboard();
  }, [academicYear]);

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      // Just navigate to students page with search query
      navigate(`/students?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };



  if (isLoading) {
    return <div className="p-8 flex items-center justify-center min-h-[50vh]">Loading dashboard...</div>;
  }

  return (
    <div className="p-6 w-full space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* POS Quick Actions Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-gradient-to-r from-blue-700 to-indigo-800 rounded-2xl p-6 text-white shadow-xl">
        <div className="flex-1 w-full max-w-md">
          <h2 className="text-2xl font-bold tracking-tight mb-2">Fee Collection Counter</h2>
          <form onSubmit={handleQuickSearch} className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-blue-200" />
            </div>
            <input
              type="text"
              className="block w-full pl-10 pr-3 py-2 border-none rounded-lg bg-white/10 text-white placeholder-blue-200 focus:outline-none focus:ring-2 focus:ring-white/50 sm:text-sm backdrop-blur-sm"
              placeholder="Quick Student Search (Name or ID)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </form>
        </div>
        <div className="flex gap-3 shrink-0">
          <Button 
            size="lg"
            onClick={() => navigate('/fee-collection')}
            className="bg-blue-600 hover:bg-blue-700 text-white border-none shadow-lg font-bold"
          >
            <IndianRupee size={20} className="mr-2" /> Collect Fee
          </Button>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: 'Collect Fee', icon: CreditCard, color: 'from-blue-500 to-blue-600', to: '/fee-collection' },
          { label: 'Add Student', icon: UserPlus, color: 'from-emerald-500 to-emerald-600', to: '/students/new' },
          { label: 'Fee History', icon: FileText, color: 'from-purple-500 to-purple-600', to: '/fee-history' },
          { label: 'ID Cards', icon: IdCard, color: 'from-amber-500 to-amber-600', to: '/id-cards' },
          { label: 'Reminders', icon: Bell, color: 'from-rose-500 to-rose-600', to: '/reminders' },
        ].map(action => {
          const Icon = action.icon;
          return (
            <button
              key={action.label}
              onClick={() => navigate(action.to)}
              className={`bg-gradient-to-br ${action.color} text-white rounded-xl p-4 flex flex-col items-center justify-center gap-2 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 group`}
            >
              <Icon size={22} className="group-hover:scale-110 transition-transform" />
              <span className="text-xs font-semibold text-center">{action.label}</span>
            </button>
          );
        })}
      </div>

      {/* Stat Cards Row 1: Today's Collection Dashboard */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Today's Collection"
          value={formatINR(stats?.todayTotal || 0)}
          icon={<IndianRupee size={20} />}
          color="green"
        />
        <StatCard
          title="Cash Collection"
          value={formatINR(stats?.todayCash || 0)}
          icon={<CreditCard size={20} />}
          color="blue"
        />
        <StatCard
          title="UPI Collection"
          value={formatINR(stats?.todayUPI || 0)}
          icon={<Smartphone size={20} />}
          color="purple"
        />
        <StatCard
          title="Bank / Chq Collection"
          value={formatINR(stats?.todayBank || 0)}
          icon={<Building size={20} />}
          color="yellow"
        />
      </div>

      {/* Stat Cards Row 2: Overviews */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Fees Collected This Month"
          value={formatINR(stats?.monthTotal || 0)}
          icon={<TrendingUp size={20} />}
          color="green"
        />
        <StatCard
          title="Pending Due Today"
          value={stats?.pendingStudentsToday || 0}
          icon={<AlertCircle size={20} />}
          color="red"
          subtitle="Students with overdue/due fees"
        />
        <StatCard
          title="Total Active Students"
          value={stats?.totalStudents || 0}
          icon={<Users size={20} />}
          color="blue"
        />
      </div>

      {/* Recent Receipts Table */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-100 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 dark:border-slate-800 flex justify-between items-center">
          <h3 className="font-bold text-gray-800 dark:text-gray-200">Recent Receipts</h3>
          <Button variant="ghost" size="sm" onClick={() => navigate('/fee-history')} className="text-blue-600 text-xs">
            View All
          </Button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-gray-500 uppercase bg-gray-50 dark:bg-slate-800/50 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3 font-medium">Receipt No</th>
                <th className="px-5 py-3 font-medium">Date</th>
                <th className="px-5 py-3 font-medium">Student</th>
                <th className="px-5 py-3 font-medium">Class</th>
                <th className="px-5 py-3 font-medium text-right">Amount</th>
                <th className="px-5 py-3 font-medium text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
              {recentReceipts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-gray-500 dark:text-slate-400">
                    No receipts generated in this academic year yet.
                  </td>
                </tr>
              ) : (
                recentReceipts.map((receipt) => (
                  <tr key={receipt.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="px-5 py-3 font-medium text-gray-900 dark:text-white">
                      {receipt.receipt_number}
                    </td>
                    <td className="px-5 py-3 text-gray-500 dark:text-slate-400">
                      {format(new Date(receipt.invoice_date), 'dd MMM yy')}
                    </td>
                    <td className="px-5 py-3">
                      <p className="font-medium text-gray-900 dark:text-white">{receipt.student_name}</p>
                      <p className="text-xs text-gray-500 dark:text-slate-400">{receipt.admission_number}</p>
                    </td>
                    <td className="px-5 py-3 text-gray-600 dark:text-slate-300">
                      {receipt.class_name} {receipt.section_name}
                    </td>
                    <td className="px-5 py-3 text-right font-medium text-gray-900 dark:text-white">
                      {formatINR(receipt.paid_amount)}
                    </td>
                    <td className="px-5 py-3 text-center">
                      <StatusBadge status={receipt.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
