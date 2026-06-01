import React, { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { useAppStore } from '@/stores/useAppStore';
import type { Class, Section, Student, FeeInvoice, FeeStructure, InstallmentPlan } from '@/types';
import { Button, Select, Input } from '@/components/ui';
import { formatINR } from '@/lib/utils/currency';
import { applyConcessionToItems } from '@/lib/utils/installments';
import { Play, CheckCircle, Loader2 } from 'lucide-react';
import { TEMPLATES } from '@/templates/types';

export default function BulkFeeCollectionPage() {
  const { academicYear } = useAppStore();
  
  const [classes, setClasses] = useState<Class[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [structures, setStructures] = useState<FeeStructure[]>([]);
  
  const [classId, setClassId] = useState<number | ''>('');
  const [sectionId, setSectionId] = useState<number | ''>('');
  
  const [selectedStudents, setSelectedStudents] = useState<Set<number>>(new Set());
  const [paymentAmounts, setPaymentAmounts] = useState<Record<number, number>>({});
  
  const [paymentMode, setPaymentMode] = useState<string>('Cash');
  const [templateId, setTemplateId] = useState<string>('modern');
  const [invoiceDate, setInvoiceDate] = useState<string>(new Date().toISOString().split('T')[0]);
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState<{success: number, failed: number, totalAmt: number}>({ success: 0, failed: 0, totalAmt: 0 });

  useEffect(() => {
    async function load() {
      const [cls, sec] = await Promise.all([api.classes.list(), api.sections.list()]);
      setClasses(cls);
      setSections(sec);
    }
    load();
  }, []);

  useEffect(() => {
    if (classId) loadStudentsAndFees();
  }, [classId, sectionId, academicYear]);

  async function loadStudentsAndFees() {
    try {
      const [stData, strData] = await Promise.all([
        api.students.list({ classId: Number(classId), sectionId: sectionId ? Number(sectionId) : null, status: 'active', academicYear }),
        api.feeStructures.list(academicYear)
      ]);
      setStudents(stData);
      setStructures(strData.filter(s => s.class_id === Number(classId)));
      setSelectedStudents(new Set(stData.map(s => s.id)));
      
      // Compute default amounts based on total structure - this is simple bulk collect
      const baseAmount = strData.filter(s => s.class_id === Number(classId)).reduce((sum, s) => sum + s.amount, 0);
      const defaults: Record<number, number> = {};
      stData.forEach(s => {
        defaults[s.id] = Math.max(0, baseAmount - s.concession_amount);
      });
      setPaymentAmounts(defaults);

    } catch (err) {
      console.error(err);
    }
  }

  const handleToggleSelectAll = () => {
    if (selectedStudents.size === students.length) {
      setSelectedStudents(new Set());
    } else {
      setSelectedStudents(new Set(students.map(s => s.id)));
    }
  };

  const handleToggleStudent = (id: number) => {
    const newSet = new Set(selectedStudents);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedStudents(newSet);
  };

  const handleGenerate = async () => {
    if (selectedStudents.size === 0) return;
    if (!confirm(`Generate receipts for ${selectedStudents.size} students?`)) return;

    setIsProcessing(true);
    setProgress(0);
    let success = 0;
    let failed = 0;
    let totalAmt = 0;
    
    const cats = await api.feeCategories.list();
    
    // Compute items once (assuming one-time fees for bulk, no specific installments)
    const baseItems = structures.map(s => {
      const cat = cats.find(c => c.id === s.fee_category_id);
      return {
        fee_category_id: s.fee_category_id,
        category_name: cat?.name || 'Fee',
        term_name: '',
        description: '',
        gross_amount: s.amount,
        concession_amount: 0,
        net_amount: s.amount
      };
    });

    const targetStudents = students.filter(s => selectedStudents.has(s.id));

    for (let i = 0; i < targetStudents.length; i++) {
      const student = targetStudents[i];
      const paidAmt = paymentAmounts[student.id] || 0;
      
      const items = applyConcessionToItems(baseItems.map(x => ({...x})), student.concession_amount);
      const gross = items.reduce((s, x) => s + x.gross_amount, 0);
      const conc = items.reduce((s, x) => s + x.concession_amount, 0);
      const net = items.reduce((s, x) => s + x.net_amount, 0);
      
      try {
        await api.invoices.create({
          student_id: student.id,
          academic_year: academicYear,
          invoice_date: invoiceDate,
          due_date: invoiceDate,
          gross_amount: gross,
          concession_amount: conc,
          net_amount: net,
          paid_amount: paidAmt,
          balance_due: Math.max(0, net - paidAmt),
          status: paidAmt >= net ? 'paid' : (paidAmt > 0 ? 'partial' : 'pending'),
          payment_mode: paymentMode,
          payment_reference: 'Bulk Collection',
          template_id: templateId,
          notes: ''
        }, items);
        success++;
        totalAmt += paidAmt;
      } catch (err) {
        failed++;
      }
      setProgress(Math.round(((i + 1) / targetStudents.length) * 100));
    }

    setResults({ success, failed, totalAmt });
    setIsProcessing(false);
  };

  return (
    <div className="p-6 w-full space-y-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Bulk Fee Collection</h2>
        <p className="text-sm text-gray-500 dark:text-slate-400">Rapidly generate standard fee receipts for an entire class.</p>
      </div>

      {!isProcessing && progress === 0 && (
        <>
          <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Class *</label>
              <Select value={classId} onChange={(e) => setClassId(e.target.value ? Number(e.target.value) : '')}>
                <option value="">Select Class</option>
                {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Section</label>
              <Select value={sectionId} onChange={(e) => setSectionId(e.target.value ? Number(e.target.value) : '')}>
                <option value="">All Sections</option>
                {sections.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Payment Mode</label>
              <Select value={paymentMode} onChange={(e) => setPaymentMode(e.target.value)}>
                <option value="Cash">Cash</option>
                <option value="Bank Transfer">Bank Transfer</option>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Date</label>
              <Input type="date" value={invoiceDate} onChange={(e) => setInvoiceDate(e.target.value)} />
            </div>
          </div>

          {classId && (
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-gray-200 dark:border-slate-800 flex justify-between items-center bg-gray-50 dark:bg-slate-800/50">
                <div className="flex items-center gap-3">
                  <input type="checkbox" checked={selectedStudents.size === students.length && students.length > 0} onChange={handleToggleSelectAll} className="w-4 h-4 rounded" />
                  <span className="font-semibold text-gray-700 dark:text-gray-300">Select All ({selectedStudents.size}/{students.length})</span>
                </div>
                <Button onClick={handleGenerate} disabled={selectedStudents.size === 0} className="bg-blue-600 hover:bg-blue-700">
                  <Play size={16} className="mr-2" /> Generate {selectedStudents.size} Receipts
                </Button>
              </div>
              <div className="max-h-[500px] overflow-y-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-white dark:bg-slate-900 sticky top-0 border-b border-gray-200 dark:border-slate-700">
                    <tr>
                      <th className="px-4 py-3 w-12"></th>
                      <th className="px-4 py-3">Student Name</th>
                      <th className="px-4 py-3">Adm No</th>
                      <th className="px-4 py-3">Concession</th>
                      <th className="px-4 py-3 text-right">Amount (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                    {students.map(s => (
                      <tr key={s.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                        <td className="px-4 py-3">
                          <input type="checkbox" checked={selectedStudents.has(s.id)} onChange={() => handleToggleStudent(s.id)} className="w-4 h-4 rounded" />
                        </td>
                        <td className="px-4 py-3 font-medium">{s.name}</td>
                        <td className="px-4 py-3 text-gray-500">{s.admission_number}</td>
                        <td className="px-4 py-3 text-emerald-600">{s.concession_amount > 0 ? formatINR(s.concession_amount) : '-'}</td>
                        <td className="px-4 py-3 text-right">
                          <input 
                            type="number" 
                            className="w-24 px-2 py-1 border rounded text-right dark:bg-slate-800 dark:border-slate-600" 
                            value={paymentAmounts[s.id] || 0}
                            onChange={(e) => setPaymentAmounts({...paymentAmounts, [s.id]: Number(e.target.value)})}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {isProcessing && (
        <div className="bg-white dark:bg-slate-900 p-12 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm text-center">
          <Loader2 size={48} className="mx-auto text-blue-600 animate-spin mb-4" />
          <h3 className="text-xl font-bold mb-2">Processing Receipts...</h3>
          <p className="text-gray-500 mb-6">{progress}% Complete</p>
          <div className="w-full bg-gray-200 dark:bg-slate-700 rounded-full h-2">
            <div className="bg-blue-600 h-2 rounded-full transition-all duration-300" style={{ width: `${progress}%` }}></div>
          </div>
        </div>
      )}

      {!isProcessing && progress > 0 && (
        <div className="bg-emerald-50 dark:bg-emerald-900/20 p-8 rounded-xl border border-emerald-200 dark:border-emerald-800 shadow-sm text-center">
          <CheckCircle size={48} className="mx-auto text-emerald-600 mb-4" />
          <h3 className="text-2xl font-bold text-emerald-800 dark:text-emerald-400 mb-2">Generation Complete!</h3>
          <div className="grid grid-cols-3 gap-4 max-w-md mx-auto mt-6">
            <div className="bg-white dark:bg-slate-900 p-4 rounded-lg shadow-sm">
              <p className="text-sm text-gray-500">Success</p>
              <p className="text-2xl font-bold text-emerald-600">{results.success}</p>
            </div>
            <div className="bg-white dark:bg-slate-900 p-4 rounded-lg shadow-sm">
              <p className="text-sm text-gray-500">Failed</p>
              <p className="text-2xl font-bold text-red-600">{results.failed}</p>
            </div>
            <div className="bg-white dark:bg-slate-900 p-4 rounded-lg shadow-sm">
              <p className="text-sm text-gray-500">Collected</p>
              <p className="text-xl font-bold text-blue-600">{formatINR(results.totalAmt)}</p>
            </div>
          </div>
          <Button onClick={() => { setProgress(0); loadStudentsAndFees(); }} className="mt-8">Collect More</Button>
        </div>
      )}

    </div>
  );
}
