import React, { useEffect, useState } from 'react';
import { useAppStore } from '@/stores/useAppStore';
import { useSchoolStore } from '@/stores/useSchoolStore';
import { api } from '@/lib/api';
import { formatINR } from '@/lib/utils/currency';
import { formatWhatsAppReminder } from '@/lib/utils/installments';
import { format } from 'date-fns';
import { MessageCircle, Search, Filter, Phone, CheckCircle2, AlertCircle, Clock, CalendarDays, Bus, Home } from 'lucide-react';
import { Button } from '@/components/ui';
import { toast } from 'sonner';

const FILTERS = [
  { id: 'all', label: 'All Defaulters', icon: AlertCircle, color: 'text-red-500' },
  { id: 'due_today', label: 'Due Today', icon: Clock, color: 'text-amber-500' },
  { id: 'due_this_week', label: 'Due This Week', icon: CalendarDays, color: 'text-blue-500' },
  { id: 'overdue', label: 'Overdue (Past Due)', icon: AlertCircle, color: 'text-red-600' },
  { id: 'transport', label: 'Transport Fee Pending', icon: Bus, color: 'text-purple-500' },
  { id: 'hostel', label: 'Hostel Fee Pending', icon: Home, color: 'text-indigo-500' },
];

export default function ReminderCenterPage() {
  const { academicYear } = useAppStore();
  const { school } = useSchoolStore();

  const [defaulters, setDefaulters] = useState<any[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState<number>(1);
  const [selectedStudents, setSelectedStudents] = useState<Set<number>>(new Set());
  const [sendingStatus, setSendingStatus] = useState<'idle' | 'sending' | 'done'>('idle');
  const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());

  useEffect(() => {
    loadData();
  }, [academicYear, filter]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [defs, temps] = await Promise.all([
        api.reminders.defaulters(academicYear, filter),
        api.reminders.list()
      ]);
      setDefaulters(defs);
      setTemplates(temps);
      if (temps.length > 0 && !temps.find((t: any) => t.id === selectedTemplate)) {
        setSelectedTemplate(temps[0].id);
      }
    } catch (err) {
      console.error('Failed to load defaulters', err);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredDefaulters = defaulters.filter(d => {
    const term = search.toLowerCase();
    const className = `${d.class_name || ''} ${d.section_name || ''}`.toLowerCase();
    return d.student_name.toLowerCase().includes(term) ||
      d.admission_number.toLowerCase().includes(term) ||
      className.includes(term) ||
      (d.parent_mobile || '').includes(term);
  });

  const toggleSelect = (id: number) => {
    const next = new Set(selectedStudents);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedStudents(next);
  };

  const toggleSelectAll = () => {
    if (selectedStudents.size === filteredDefaulters.length) {
      setSelectedStudents(new Set());
    } else {
      setSelectedStudents(new Set(filteredDefaulters.map(d => d.id)));
    }
  };

  const sendReminder = async (studentInstallment: any) => {
    const template = templates.find(t => t.id === selectedTemplate)?.template_text;
    if (!template || !studentInstallment.parent_whatsapp) {
      toast.error(`Cannot send to ${studentInstallment.student_name} (Missing WhatsApp number or Template)`);
      return;
    }

    const parentNameStr = studentInstallment.parent_name && studentInstallment.parent_name.trim() !== ''
      ? studentInstallment.parent_name.trim()
      : 'Parent/Guardian';

    const message = formatWhatsAppReminder(template, {
      student_name: studentInstallment.student_name,
      parent_name: parentNameStr,
      amount: studentInstallment.balance_due.toString(),
      due_date: studentInstallment.due_date ? format(new Date(studentInstallment.due_date), 'dd-MMM-yyyy') : 'Due Date Not Assigned',
      school_name: school?.name || 'School',
      class: `${studentInstallment.class_name || ''} ${studentInstallment.section_name || ''}`,
      receipt_number: 'N/A'
    });

    const url = `https://wa.me/91${studentInstallment.parent_whatsapp}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };

  const handleBulkSend = async () => {
    if (selectedStudents.size === 0) return;
    if (!confirm(`Send WhatsApp reminders to ${selectedStudents.size} students? This will open ${selectedStudents.size} browser tabs.`)) return;

    setSendingStatus('sending');
    const toSend = defaulters.filter(d => selectedStudents.has(d.id));

    for (const d of toSend) {
      if (d.parent_whatsapp) {
        sendReminder(d);
        await new Promise(r => setTimeout(r, 800));
      }
    }

    setSendingStatus('done');
    setTimeout(() => {
      setSelectedStudents(new Set());
      setSendingStatus('idle');
    }, 2000);
  };

  const today = new Date().toISOString().split('T')[0];
  const templateText = templates.find(t => t.id === selectedTemplate)?.template_text || '';

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <MessageCircle className="text-green-500" size={24} /> WhatsApp Reminder Center
          </h1>
          <p className="text-gray-500 dark:text-slate-400 text-sm mt-1">Send fee reminders directly to parents' WhatsApp.</p>
        </div>

        <div className="flex gap-3">
          <Button
            variant="default"
            className="bg-green-600 hover:bg-green-700 text-white"
            disabled={selectedStudents.size === 0 || sendingStatus === 'sending'}
            onClick={handleBulkSend}
          >
            {sendingStatus === 'sending' ? 'Sending...' :
              sendingStatus === 'done' ? <><CheckCircle2 className="mr-2" size={18} />Sent!</> :
                <><MessageCircle className="mr-2" size={18} />Send Bulk Reminder ({selectedStudents.size})</>}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* Left Sidebar */}
        <div className="md:col-span-1 space-y-4">
          {/* Filters */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
            <h3 className="font-bold text-gray-800 dark:text-white mb-3 flex items-center gap-2 text-sm">
              <Filter size={15} className="text-gray-400" /> Filters
            </h3>
            <div className="space-y-1">
              {FILTERS.map(f => {
                const Icon = f.icon;
                const isActive = filter === f.id;
                return (
                  <button
                    key={f.id}
                    onClick={() => setFilter(f.id)}
                    className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-all flex items-center gap-2 ${
                      isActive
                        ? 'bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 font-semibold border border-blue-200 dark:border-blue-500/30'
                        : 'text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800 border border-transparent'
                    }`}
                  >
                    <Icon size={14} className={isActive ? 'text-blue-600 dark:text-blue-400' : f.color} />
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Message Template */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
            <h3 className="font-bold text-gray-800 dark:text-white mb-3 text-sm">Message Template</h3>
            <select
              className="w-full border border-gray-200 dark:border-slate-700 rounded-lg text-sm bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={selectedTemplate}
              onChange={(e) => setSelectedTemplate(Number(e.target.value))}
            >
              {templates.map(t => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
            {templateText && (
              <div className="mt-3 p-3 bg-gray-50 dark:bg-slate-800 rounded-lg border border-gray-100 dark:border-slate-700">
                <p className="text-xs text-gray-500 dark:text-slate-400 font-medium mb-1 uppercase tracking-wider">Preview</p>
                <p className="text-xs text-gray-700 dark:text-slate-300 font-mono leading-relaxed whitespace-pre-wrap break-words">{templateText}</p>
              </div>
            )}
          </div>
        </div>

        {/* Main Table */}
        <div className="md:col-span-3 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl shadow-sm flex flex-col" style={{ height: '70vh' }}>
          {/* Table Header */}
          <div className="p-4 border-b border-gray-100 dark:border-slate-800 flex justify-between items-center gap-4 shrink-0">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500 pointer-events-none" size={16} />
              <input
                type="text"
                placeholder="Search students, phone..."
                className="w-full pl-9 pr-4 py-2 border border-gray-200 dark:border-slate-700 rounded-lg text-sm bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            <div className="text-sm text-gray-500 dark:text-slate-400 shrink-0">
              {filteredDefaulters.length} student{filteredDefaulters.length !== 1 ? 's' : ''}
            </div>
          </div>

          {/* Table Content */}
          <div className="flex-1 overflow-auto">
            {isLoading ? (
              <div className="flex items-center justify-center h-full text-gray-500 dark:text-slate-400">
                <div className="text-center">
                  <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                  <p className="text-sm">Loading defaulters...</p>
                </div>
              </div>
            ) : filteredDefaulters.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-gray-500 dark:text-slate-400">
                <CheckCircle2 size={48} className="text-green-400 mb-4 opacity-50" />
                <p className="font-medium text-gray-700 dark:text-slate-300">No defaulters found</p>
                <p className="text-sm mt-1">All students are up to date for this filter.</p>
              </div>
            ) : (
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 dark:bg-slate-800/70 sticky top-0 z-10">
                  <tr>
                    <th className="px-4 py-3 text-center w-10">
                      <input
                        type="checkbox"
                        className="rounded border-gray-300 dark:border-slate-600 text-blue-600 cursor-pointer"
                        checked={selectedStudents.size === filteredDefaulters.length && filteredDefaulters.length > 0}
                        onChange={toggleSelectAll}
                      />
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider">Student</th>
                    <th className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider">Class</th>
                    <th className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider text-right">Balance Due</th>
                    <th className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider">Due Date</th>
                    <th className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {filteredDefaulters.map(d => {
                    const isOverdue = d.due_date && d.due_date < today;
                    const isSelected = selectedStudents.has(d.id);
                    const isExpanded = expandedRows.has(d.id);
                    
                    return (
                      <React.Fragment key={d.id}>
                        <tr
                          className={`transition-colors ${
                            isSelected
                              ? 'bg-blue-50/50 dark:bg-blue-500/5'
                              : 'hover:bg-gray-50 dark:hover:bg-slate-800/40'
                          }`}
                        >
                          <td className="px-4 py-3 text-center">
                            <input
                              type="checkbox"
                              className="rounded border-gray-300 dark:border-slate-600 text-blue-600 cursor-pointer"
                              checked={isSelected}
                              onChange={() => toggleSelect(d.id)}
                            />
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <button 
                                onClick={() => {
                                  const next = new Set(expandedRows);
                                  if (next.has(d.id)) next.delete(d.id);
                                  else next.add(d.id);
                                  setExpandedRows(next);
                                }}
                                className="text-gray-400 hover:text-gray-600 font-mono text-xs w-4 h-4 flex items-center justify-center border rounded border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800"
                              >
                                {isExpanded ? '−' : '+'}
                              </button>
                              <div>
                                <p className="font-semibold text-gray-900 dark:text-white">{d.student_name}</p>
                                <p className="text-xs text-gray-500 dark:text-slate-400">
                                  {d.admission_number}
                                  {d.parent_mobile && <span className="ml-2 inline-flex items-center gap-0.5"><Phone size={10} />{d.parent_mobile}</span>}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-gray-600 dark:text-slate-400">
                            {d.class_name} {d.section_name}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <span className="font-bold text-red-600 dark:text-red-400">{formatINR(d.balance_due)}</span>
                          </td>
                          <td className="px-4 py-3">
                            {d.due_date ? (
                              <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                                isOverdue
                                  ? 'bg-red-100 dark:bg-red-500/15 text-red-700 dark:text-red-400'
                                  : 'bg-blue-100 dark:bg-blue-500/15 text-blue-700 dark:text-blue-400'
                              }`}>
                                {format(new Date(d.due_date), 'dd MMM')}
                                {isOverdue && ' ⚠'}
                              </span>
                            ) : (
                              <span className="text-xs text-gray-400 dark:text-slate-500">N/A</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-500/10 hover:text-green-700 dark:hover:text-green-300"
                              disabled={!d.parent_whatsapp}
                              onClick={() => sendReminder(d)}
                              title={!d.parent_whatsapp ? 'No WhatsApp number' : 'Send reminder'}
                            >
                              <MessageCircle size={15} className="mr-1" />
                              Send
                            </Button>
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr className="bg-gray-50/50 dark:bg-slate-900/40">
                            <td></td>
                            <td colSpan={5} className="px-6 py-3">
                              <div className="border border-gray-100 dark:border-slate-800 rounded-lg overflow-hidden bg-white dark:bg-slate-900">
                                <table className="w-full text-xs text-left">
                                  <thead className="bg-gray-50 dark:bg-slate-800 text-gray-500 dark:text-slate-400 uppercase tracking-wider font-semibold">
                                    <tr>
                                      <th className="px-3 py-2">Fee Head / Category</th>
                                      <th className="px-3 py-2">Term Name</th>
                                      <th className="px-3 py-2 text-right">Balance Due</th>
                                      <th className="px-3 py-2">Due Date</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-gray-700 dark:text-slate-300">
                                    {d.items.map((item: any) => (
                                      <tr key={item.id}>
                                        <td className="px-3 py-2 font-medium">{item.category_name}</td>
                                        <td className="px-3 py-2">{item.term_name}</td>
                                        <td className="px-3 py-2 text-right font-semibold text-red-600 dark:text-red-400">{formatINR(item.balance_due)}</td>
                                        <td className="px-3 py-2">{item.due_date ? format(new Date(item.due_date), 'dd MMM yyyy') : 'N/A'}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
