import React, { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { useAppStore } from '@/stores/useAppStore';
import { Button } from '@/components/ui';
import { BarChart3, FileSpreadsheet, Download, TrendingUp, AlertCircle, Calendar, MessageCircle } from 'lucide-react';
import { exportCollectionReport, exportPendingFees, exportClassWiseReport } from '@/lib/utils/exportExcel';
import { formatINR } from '@/lib/utils/currency';
import { toast } from 'sonner';

export default function ReportsPage() {
  const { academicYear } = useAppStore();
  const [activeTab, setActiveTab] = useState<'collection' | 'pending' | 'classwise'>('collection');
  
  const [collectionData, setCollectionData] = useState<any[]>([]);
  const [pendingData, setPendingData] = useState<any[]>([]);
  const [classwiseData, setClasswiseData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    loadData();
  }, [academicYear, activeTab]);

  async function loadData() {
    setIsLoading(true);
    try {
      if (activeTab === 'collection') {
        const data = await api.invoices.list({ academicYear });
        setCollectionData(data);
      } else if (activeTab === 'pending') {
        const data = await api.reports.pending(academicYear);
        setPendingData(data);
      } else if (activeTab === 'classwise') {
        const data = await api.reports.classWise(academicYear);
        setClasswiseData(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }

  const handleExport = () => {
    if (activeTab === 'collection') exportCollectionReport(collectionData, `Collection_Report_${academicYear}.xlsx`);
    if (activeTab === 'pending') exportPendingFees(pendingData, `Pending_Fees_${academicYear}.xlsx`);
    if (activeTab === 'classwise') exportClassWiseReport(classwiseData, `Classwise_Report_${academicYear}.xlsx`);
  };

  return (
    <div className="p-6 w-full space-y-6">
      
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Financial Reports</h2>
          <p className="text-sm text-gray-500 dark:text-slate-400">Generate and export fee collection and pending reports.</p>
        </div>
        <Button onClick={handleExport} className="bg-emerald-600 hover:bg-emerald-700">
          <FileSpreadsheet size={16} className="mr-2" /> Export to Excel
        </Button>
      </div>

      <div className="flex border-b border-gray-200 dark:border-slate-800 gap-6">
        <button 
          onClick={() => setActiveTab('collection')}
          className={`pb-3 font-medium text-sm border-b-2 transition-colors flex items-center gap-2 ${activeTab === 'collection' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
        >
          <TrendingUp size={16} /> Collection Register
        </button>
        <button 
          onClick={() => setActiveTab('pending')}
          className={`pb-3 font-medium text-sm border-b-2 transition-colors flex items-center gap-2 ${activeTab === 'pending' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
        >
          <AlertCircle size={16} /> Defaulters / Pending
        </button>
        <button 
          onClick={() => setActiveTab('classwise')}
          className={`pb-3 font-medium text-sm border-b-2 transition-colors flex items-center gap-2 ${activeTab === 'classwise' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
        >
          <BarChart3 size={16} /> Class-wise Summary
        </button>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto min-h-[400px] max-h-[600px]">
          <table className="w-full text-sm text-left">
            {activeTab === 'collection' && (
              <>
                <thead className="bg-gray-50 dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700 sticky top-0">
                  <tr>
                    <th className="px-4 py-3 font-medium">Date</th>
                    <th className="px-4 py-3 font-medium">Receipt No</th>
                    <th className="px-4 py-3 font-medium">Student</th>
                    <th className="px-4 py-3 font-medium text-right">Collected (₹)</th>
                    <th className="px-4 py-3 font-medium text-center">Mode</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {collectionData.map((d, i) => (
                    <tr key={i} className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                      <td className="px-4 py-3">{d.invoice_date}</td>
                      <td className="px-4 py-3">{d.receipt_number}</td>
                      <td className="px-4 py-3">{d.student_name} <span className="text-xs text-gray-500">({d.class_name})</span></td>
                      <td className="px-4 py-3 text-right font-medium text-emerald-600">{formatINR(d.paid_amount)}</td>
                      <td className="px-4 py-3 text-center">{d.payment_mode}</td>
                    </tr>
                  ))}
                </tbody>
              </>
            )}

            {activeTab === 'pending' && (
              <>
                <thead className="bg-gray-50 dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700 sticky top-0">
                  <tr>
                    <th className="px-4 py-3 font-medium">Student</th>
                    <th className="px-4 py-3 font-medium">Class</th>
                    <th className="px-4 py-3 font-medium">Contact</th>
                    <th className="px-4 py-3 font-medium text-right">Total Fee (₹)</th>
                    <th className="px-4 py-3 font-medium text-right">Pending Balance (₹)</th>
                    <th className="px-4 py-3 font-medium text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {pendingData.map((d, i) => (
                    <tr key={i} className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                      <td className="px-4 py-3">{d.student_name} <br/><span className="text-xs text-gray-500">{d.admission_number}</span></td>
                      <td className="px-4 py-3">{d.class_name} {d.section_name}</td>
                      <td className="px-4 py-3">{d.parent_mobile}</td>
                      <td className="px-4 py-3 text-right">{formatINR(d.total_net)}</td>
                      <td className="px-4 py-3 text-right font-bold text-red-600">{formatINR(d.total_balance)}</td>
                      <td className="px-4 py-3 text-center">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="text-green-600 hover:text-green-700 hover:bg-green-50 rounded-full"
                          onClick={() => {
                            if (!d.parent_mobile) return toast.error('No mobile number available for this student.');
                            const text = encodeURIComponent(`Dear Parent,\nThis is a gentle reminder that fee dues of ${formatINR(d.total_balance)} for your child ${d.student_name} are pending. Kindly clear the dues at the earliest.\n\nThank you.`);
                            window.open(`https://wa.me/91${d.parent_mobile}?text=${text}`, '_blank');
                          }}
                          title="Send WhatsApp Reminder"
                        >
                          <MessageCircle size={18} />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </>
            )}

            {activeTab === 'classwise' && (
              <>
                <thead className="bg-gray-50 dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700 sticky top-0">
                  <tr>
                    <th className="px-4 py-3 font-medium">Class Name</th>
                    <th className="px-4 py-3 font-medium text-right">Expected (₹)</th>
                    <th className="px-4 py-3 font-medium text-right">Collected (₹)</th>
                    <th className="px-4 py-3 font-medium text-right">Pending (₹)</th>
                    <th className="px-4 py-3 font-medium text-center">Collection %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {classwiseData.map((d, i) => {
                    const expected = d.total_collected + d.total_pending;
                    const pct = expected > 0 ? ((d.total_collected / expected) * 100).toFixed(1) : 0;
                    return (
                      <tr key={i} className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                        <td className="px-4 py-3 font-medium">{d.class_name}</td>
                        <td className="px-4 py-3 text-right">{formatINR(expected)}</td>
                        <td className="px-4 py-3 text-right text-emerald-600">{formatINR(d.total_collected)}</td>
                        <td className="px-4 py-3 text-right text-red-600">{formatINR(d.total_pending)}</td>
                        <td className="px-4 py-3 text-center">
                          <div className="w-full bg-gray-200 rounded-full h-2 mt-1">
                            <div className="bg-blue-600 h-2 rounded-full" style={{ width: `${pct}%` }}></div>
                          </div>
                          <span className="text-xs text-gray-500">{pct}%</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </>
            )}
          </table>
          
          {!isLoading && 
            ((activeTab === 'collection' && collectionData.length === 0) ||
            (activeTab === 'pending' && pendingData.length === 0) ||
            (activeTab === 'classwise' && classwiseData.length === 0)) && (
            <div className="p-12 text-center text-gray-500">No data available for the selected filters.</div>
          )}
          {isLoading && <div className="p-12 text-center text-gray-500">Loading report data...</div>}
        </div>
      </div>
    </div>
  );
}
