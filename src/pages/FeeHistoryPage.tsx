import React, { useState, useEffect, useRef } from 'react';
import { api } from '@/lib/api';
import { useAppStore } from '@/stores/useAppStore';
import type { FeeInvoice, Class } from '@/types';
import { Button, Input, Select } from '@/components/ui';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatINR } from '@/lib/utils/currency';
import { format } from 'date-fns';
import { Search, Trash2, Eye, FileText, Download, MessageCircle, X } from 'lucide-react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { toast } from 'sonner';
import ReceiptPreview from '@/components/receipt/ReceiptPreview';
import ReceiptActions from '@/components/receipt/ReceiptActions';

export default function FeeHistoryPage() {
  const { academicYear } = useAppStore();
  const [invoices, setInvoices] = useState<FeeInvoice[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Viewing state
  const [viewingInvoice, setViewingInvoice] = useState<FeeInvoice | null>(null);
  const [viewingItems, setViewingItems] = useState<any[]>([]);
  const [isViewing, setIsViewing] = useState(false);

  // Filters
  const [search, setSearch] = useState('');
  const [classId, setClassId] = useState<number | ''>('');
  const [status, setStatus] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const parentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function loadClasses() {
      const cls = await api.classes.list();
      setClasses(cls);
    }
    loadClasses();
  }, []);

  useEffect(() => {
    loadInvoices();
  }, [academicYear, search, classId, status, dateFrom, dateTo]);

  async function loadInvoices() {
    setIsLoading(true);
    try {
      const data = await api.invoices.list({
        academicYear,
        search,
        classId: classId || undefined,
        status: status !== 'all' ? status : undefined,
        startDate: dateFrom || undefined,
        endDate: dateTo || undefined
      });
      setInvoices(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleDelete(id: number, receiptNo: string) {
    if (confirm(`Are you sure you want to delete receipt ${receiptNo}? This cannot be undone.`)) {
      try {
        await api.invoices.delete(id);
        loadInvoices();
      } catch (err) {
        console.error(err);
        toast.error('Failed to delete receipt');
      }
    }
  }

  async function handleViewReceipt(id: number) {
    try {
      const inv = await api.invoices.get(id);
      const items = await api.invoices.items(id);
      if (inv) {
        setViewingInvoice(inv);
        setViewingItems(items);
        setIsViewing(true);
      }
    } catch (error) {
      toast.error('Failed to load receipt details');
    }
  }

  const virtualizer = useVirtualizer({
    count: invoices.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 64, // Approximate row height
    overscan: 10,
  });

  return (
    <div className="p-6 w-full h-full flex flex-col space-y-6 overflow-hidden">
      
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Fee Receipts History</h2>
          <p className="text-sm text-gray-500 dark:text-slate-400">View and manage all generated fee receipts.</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm flex flex-wrap gap-4 shrink-0">
        <div className="flex-1 min-w-[200px] relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Search receipt no, student name..."
            className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-slate-700 rounded-lg bg-transparent focus:ring-2 focus:ring-blue-500 text-sm text-gray-900 dark:text-white"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={classId} onChange={(e) => setClassId(e.target.value ? Number(e.target.value) : '')} className="min-w-[150px] text-sm bg-white dark:bg-slate-900 text-gray-900 dark:text-white">
          <option value="">All Classes</option>
          {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
        <Select value={status} onChange={(e) => setStatus(e.target.value)} className="min-w-[150px] text-sm bg-white dark:bg-slate-900 text-gray-900 dark:text-white">
          <option value="all">All Statuses</option>
          <option value="paid">Paid</option>
          <option value="partial">Partial</option>
          <option value="pending">Pending</option>
        </Select>
        <div className="flex gap-2 items-center">
          <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="w-auto text-sm" />
          <span className="text-gray-500">to</span>
          <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="w-auto text-sm" />
        </div>
      </div>

      {/* Table Area (Virtualized) */}
      <div className="flex-1 flex flex-col bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm overflow-hidden min-h-0">
        
        {/* Fixed Header */}
        <div className="w-full text-sm text-left bg-gray-50 dark:bg-slate-800/50 border-b border-gray-200 dark:border-slate-700 text-xs uppercase text-gray-500 dark:text-slate-400 shrink-0">
          <div className="flex px-4 py-3">
            <div className="w-[15%]">Receipt No</div>
            <div className="w-[12%]">Date</div>
            <div className="w-[28%]">Student Details</div>
            <div className="w-[12%] text-right">Net Amt</div>
            <div className="w-[12%] text-right">Paid</div>
            <div className="w-[10%] text-center">Status</div>
            <div className="w-[11%] text-right">Actions</div>
          </div>
        </div>

        {/* Scrollable Body */}
        <div 
          ref={parentRef} 
          className="flex-1 overflow-y-auto custom-scrollbar relative"
        >
          {isLoading ? (
            <div className="flex items-center justify-center h-full text-gray-500">Loading receipts...</div>
          ) : invoices.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-500">
              <FileText size={48} className="mb-4 opacity-20" />
              <p>No receipts found.</p>
            </div>
          ) : (
            <div
              style={{
                height: `${virtualizer.getTotalSize()}px`,
                width: '100%',
                position: 'relative',
              }}
            >
              {virtualizer.getVirtualItems().map((virtualItem) => {
                const inv = invoices[virtualItem.index];
                return (
                  <div
                    key={virtualItem.key}
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: `${virtualItem.size}px`,
                      transform: `translateY(${virtualItem.start}px)`,
                    }}
                    className="flex items-center px-4 border-b border-gray-100 dark:border-slate-800 hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors group text-sm"
                  >
                    <div className="w-[15%] font-medium text-gray-900 dark:text-white truncate pr-2">{inv.receipt_number}</div>
                    <div className="w-[12%] text-gray-600 dark:text-slate-400 truncate pr-2">{format(new Date(inv.invoice_date), 'dd-MMM-yy')}</div>
                    <div className="w-[28%] pr-2">
                      <p className="font-medium text-gray-900 dark:text-white truncate">{inv.student_name}</p>
                      <p className="text-xs text-gray-500 dark:text-slate-400 truncate">{inv.class_name} {inv.section_name} | {inv.admission_number}</p>
                    </div>
                    <div className="w-[12%] text-right font-medium text-gray-900 dark:text-white pr-4 truncate">{formatINR(inv.net_amount)}</div>
                    <div className="w-[12%] text-right font-medium text-emerald-600 pr-4 truncate">{formatINR(inv.paid_amount)}</div>
                    <div className="w-[10%] text-center pr-2"><StatusBadge status={inv.status} /></div>
                    <div className="w-[11%] flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => handleViewReceipt(inv.id)} className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded" title="View/Print"><Eye size={16} /></button>
                      <button onClick={() => handleViewReceipt(inv.id)} className="p-1.5 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded" title="Download PDF"><Download size={16} /></button>
                      <button className="p-1.5 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/30 rounded" title="Share via WhatsApp" onClick={() => {
                        const message = `Dear ${inv.parent_name || 'Parent'}, your fee receipt ${inv.receipt_number} for ${inv.student_name} is generated. Amount paid: ${formatINR(inv.paid_amount)}.`;
                        window.open(`https://wa.me/91${inv.parent_mobile}?text=${encodeURIComponent(message)}`, '_blank');
                      }}><MessageCircle size={16} /></button>
                      <button onClick={() => handleDelete(inv.id, inv.receipt_number)} className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded" title="Delete"><Trash2 size={16} /></button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        <div className="px-6 py-3 border-t border-gray-200 dark:border-slate-800 text-xs text-gray-500 dark:text-slate-400 shrink-0 bg-white dark:bg-slate-900">
          Showing {invoices.length} receipts
        </div>
      </div>

      {/* Receipt View Modal */}
      {isViewing && viewingInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-6">
          <div className="bg-slate-200 dark:bg-slate-950 w-full max-w-6xl h-full flex flex-col rounded-xl overflow-hidden shadow-2xl relative">
            <div className="p-4 flex justify-between items-center bg-white/50 dark:bg-slate-900/50 backdrop-blur-md border-b border-gray-200 dark:border-slate-800 shadow-sm z-10 shrink-0">
              <h3 className="font-bold text-gray-900 dark:text-white">Receipt {viewingInvoice.receipt_number}</h3>
              <div className="flex items-center gap-4">
                <ReceiptActions invoiceId={viewingInvoice.id} student={viewingInvoice as any} />
                <button 
                  onClick={() => setIsViewing(false)}
                  className="p-2 text-gray-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full transition-colors"
                >
                  <X size={20} />
                </button>
              </div>
            </div>
            
            <div className="flex-1 overflow-auto p-8 flex justify-center custom-scrollbar relative">
              <ReceiptPreview 
                student={viewingInvoice as any}
                items={viewingItems}
                paymentAmount={viewingInvoice.paid_amount}
                paymentMode={viewingInvoice.payment_mode}
                paymentReference={viewingInvoice.payment_reference || ''}
                invoiceDate={viewingInvoice.invoice_date}
                templateId={viewingInvoice.template_id || 'modern'}
                generatedInvoiceId={viewingInvoice.id}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
