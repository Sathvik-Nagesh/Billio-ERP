import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { api } from '@/lib/api';
import { useAppStore } from '@/stores/useAppStore';
import { useSchoolStore } from '@/stores/useSchoolStore';
import { useReceiptStore } from '@/stores/useReceiptStore';
import type { Student, FeeCategory, StudentInstallment, TemplateId } from '@/types';
import type { ReceiptLineItem } from '@/stores/useReceiptStore';
import StudentAutocomplete from '@/components/receipt/StudentAutocomplete';
import { Button, Input, Select } from '@/components/ui';
import { TEMPLATES } from '@/templates/types';
import { formatINR } from '@/lib/utils/currency';
import { applyConcessionToItems } from '@/lib/utils/installments';
import { generateUPIQR } from '@/lib/utils/qrCode';
import { Check, CreditCard, FileText, ChevronRight, Calculator, Receipt, RefreshCw } from 'lucide-react';
// We'll assume ReceiptPreview and ReceiptActions will be built next
import ReceiptPreview from '@/components/receipt/ReceiptPreview';
import ReceiptActions from '@/components/receipt/ReceiptActions';
import { toast } from 'sonner';

export default function FeeCollectionPage() {
  const [searchParams] = useSearchParams();
  const studentId = searchParams.get('studentId');
  const navigate = useNavigate();
  
  const { academicYear } = useAppStore();
  const { school } = useSchoolStore();
  
  const store = useReceiptStore();
  
  const [categories, setCategories] = useState<FeeCategory[]>([]);
  const [installments, setInstallments] = useState<StudentInstallment[]>([]);
  
  // Selection state
  const [selectedInsts, setSelectedInsts] = useState<number[]>([]);     // installment ids selected
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedInvoiceId, setGeneratedInvoiceId] = useState<number | null>(null);

  useEffect(() => {
    // Reset store on mount
    store.reset();
    if (studentId) {
      loadStudent(Number(studentId));
    }
  }, [studentId]);

  async function loadStudent(id: number) {
    try {
      const student = await api.students.get(id);
      if (student) {
        store.setStudent(student);
        loadFeeData(student.id);
      }
    } catch (err) {
      console.error('Failed to load student', err);
    }
  }

  async function loadFeeData(studentId: number) {
    try {
      const [cats, insts] = await Promise.all([
        api.feeCategories.list(),
        api.studentInstallments.list(studentId, academicYear)
      ]);
      setCategories(cats);
      setInstallments(insts);
    } catch (err) {
      console.error('Failed to load fee data', err);
    }
  }

  useEffect(() => {
    if (!store.student) return;

    const newItems: ReceiptLineItem[] = [];

    installments.forEach(inst => {
      if (selectedInsts.includes(inst.id)) {
        const cat = categories.find(c => c.id === inst.fee_category_id);
        newItems.push({
          fee_category_id: inst.fee_category_id || 0,
          category_name: cat?.name || inst.category_name || 'Unknown',
          term_name: inst.term_name,
          description: '',
          gross_amount: inst.balance_due, // We collect the remaining balance
          concession_amount: 0, // concession is already applied at generation
          net_amount: inst.balance_due,
          student_installment_id: inst.id
        } as any);
      }
    });

    store.setItems(newItems);
    
  }, [selectedInsts, installments, categories]);

  const handleToggleInst = (instId: number) => {
    setSelectedInsts(prev => 
      prev.includes(instId) ? prev.filter(id => id !== instId) : [...prev, instId]
    );
  };

  const handleGenerate = async () => {
    if (!store.student || store.selectedItems.length === 0 || !school) {
      toast.error("Please select a student and at least one fee item.");
      return;
    }
    
    setIsGenerating(true);
    try {
      // 1. Get next receipt number
      const receipt_number = await api.invoices.nextReceiptNumber(academicYear);
      
      // We will generate the receipt number string on backend, but let's just pass data
      const invoiceData = {
        student_id: store.student.id,
        academic_year: academicYear,
        invoice_date: store.invoiceDate,
        due_date: store.invoiceDate, // Immediate due
        gross_amount: store.grossAmount,
        concession_amount: store.concessionAmount,
        net_amount: store.netAmount,
        paid_amount: Number(store.paymentAmount) || 0,
        balance_due: store.balanceDue,
        status: (Number(store.paymentAmount) || 0) >= store.netAmount ? 'paid' : ((Number(store.paymentAmount) || 0) > 0 ? 'partial' : 'pending'),
        payment_mode: store.paymentMode,
        payment_reference: store.paymentReference,
        template_id: store.templateId,
        notes: store.notes
      };

      const invoice = await api.invoices.create(invoiceData, store.selectedItems);
      setGeneratedInvoiceId(invoice.id);
      
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || 'Failed to generate receipt');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="flex h-[calc(100vh-64px)] w-full overflow-hidden bg-gray-50 dark:bg-slate-950">
      
      {/* Left Pane: Form */}
      <div className="w-full lg:w-[45%] xl:w-[40%] flex flex-col border-r border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl z-10 overflow-y-auto custom-scrollbar relative">
        
        <div className="p-5 border-b border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 sticky top-0 z-20 flex justify-between items-center">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Receipt size={22} className="text-blue-600" /> New Fee Receipt
          </h2>
          {generatedInvoiceId && (
            <Button 
              size="sm"
              onClick={() => {
                setGeneratedInvoiceId(null);
                setSelectedInsts([]);
                if (store.student) loadFeeData(store.student.id);
                store.reset();
              }}
              className="bg-gray-100 hover:bg-gray-200 text-gray-800 border border-gray-300 dark:bg-slate-800 dark:text-white dark:border-slate-700"
            >
              <RefreshCw size={14} className="mr-2" /> New Receipt
            </Button>
          )}
        </div>

        {generatedInvoiceId ? (
          <div className="p-10 flex flex-col items-center justify-center text-center space-y-4 h-full">
            <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-2">
              <Check size={40} />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white">Receipt Generated!</h3>
            <p className="text-gray-500 dark:text-slate-400 max-w-sm">
              The fee receipt has been successfully created and saved to the database. You can now print, download as PDF, or send it via WhatsApp using the actions in the right panel.
            </p>
          </div>
        ) : (
          <div className="p-5 space-y-6">
          {/* 1. Student Selection */}
          <section>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">1. Select Student</label>
            <StudentAutocomplete 
              selectedStudent={store.student} 
              onSelect={(s) => { store.setStudent(s); loadFeeData(s.id); }} 
              onClear={() => { store.setStudent(null); setInstallments([]); setSelectedInsts([]); }}
            />
          </section>

          {store.student && (
            <>
              {/* 2. Fee Selection */}
              <section className="animate-in fade-in slide-in-from-top-2">
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 flex items-center justify-between">
                  <span>2. Select Fees to Collect</span>
                  <span className="text-xs font-normal text-gray-500">Class: {store.student.class_name}</span>
                </label>
                
                {installments.length === 0 ? (
                  <div className="p-4 bg-amber-50 text-amber-800 rounded-lg text-sm border border-amber-200">
                    No installments generated for this student. Please go to Fee Setup to Generate Bills.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {installments.filter(i => i.status !== 'paid').map(inst => {
                      const isSelected = selectedInsts.includes(inst.id);
                      
                      return (
                        <div 
                          key={inst.id} 
                          onClick={() => handleToggleInst(inst.id)}
                          className={`p-3 flex items-center justify-between cursor-pointer rounded-lg border transition-colors ${isSelected ? 'bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-800' : 'bg-white border-gray-200 hover:bg-gray-50 dark:bg-slate-900 dark:border-slate-700 dark:hover:bg-slate-800'}`}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 ${isSelected ? 'bg-blue-600 border-blue-600 text-white' : 'border-gray-300 dark:border-slate-600'}`}>
                              {isSelected && <Check size={14} />}
                            </div>
                            <div>
                              <span className="font-medium text-gray-900 dark:text-white text-sm block">{inst.category_name} - {inst.term_name}</span>
                              <span className="text-xs text-gray-500">Due: {inst.due_date || 'N/A'}</span>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="font-semibold text-gray-900 dark:text-white block">{formatINR(inst.balance_due)}</span>
                            {inst.status === 'partial' && <span className="text-xs text-amber-600 bg-amber-100 px-1.5 py-0.5 rounded">Partial</span>}
                            {inst.status === 'overdue' && <span className="text-xs text-red-600 bg-red-100 px-1.5 py-0.5 rounded">Overdue</span>}
                          </div>
                        </div>
                      );
                    })}
                    {installments.filter(i => i.status !== 'paid').length === 0 && (
                      <div className="p-4 bg-green-50 text-green-800 rounded-lg text-sm border border-green-200 text-center">
                        All fees are paid for this student! 🎉
                      </div>
                    )}
                  </div>
                )}
              </section>

              {/* 3. Payment Details */}
              {store.selectedItems.length > 0 && (
                <section className="animate-in fade-in slide-in-from-top-2">
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 flex items-center gap-2">
                    <Calculator size={16} /> 3. Payment Summary & Details
                  </label>
                  
                  <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-gray-200 dark:border-slate-700 space-y-4">
                    
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm text-gray-600 dark:text-slate-400">
                        <span>Gross Total</span>
                        <span>{formatINR(store.grossAmount)}</span>
                      </div>
                      {store.concessionAmount > 0 && (
                        <div className="flex justify-between text-sm text-emerald-600 font-medium">
                          <span>Scholarship / Concession</span>
                          <span>-{formatINR(store.concessionAmount)}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-base font-bold text-gray-900 dark:text-white pt-2 border-t border-gray-200 dark:border-slate-600">
                        <span>Net Payable</span>
                        <span>{formatINR(store.netAmount)}</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 pt-4">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 dark:text-slate-400 mb-1">Amount Paying Now (₹)</label>
                        <Input 
                          type="number" 
                          min="0"
                          max={store.netAmount}
                          value={store.paymentAmount} 
                          onChange={(e) => {
                            const val = e.target.value ? Number(e.target.value) : '';
                            store.setPaymentAmount(val);
                          }}
                          className={`font-bold text-lg border-blue-200 dark:border-blue-800 ${Number(store.paymentAmount) > store.netAmount ? 'text-red-600 border-red-300 focus:ring-red-500' : 'text-blue-600 dark:text-blue-400'}`}
                        />
                        {Number(store.paymentAmount) > store.netAmount ? (
                          <p className="text-xs text-red-600 font-semibold mt-1">Amount cannot exceed outstanding balance.</p>
                        ) : store.balanceDue > 0 ? (
                          <p className="text-xs text-red-500 font-medium mt-1">Balance: {formatINR(store.balanceDue)}</p>
                        ) : null}
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 dark:text-slate-400 mb-1">Payment Mode</label>
                        <Select value={store.paymentMode} onChange={(e) => store.setPaymentMode(e.target.value as any)}>
                          <option value="Cash">Cash</option>
                          <option value="UPI">UPI</option>
                          <option value="Cheque">Cheque</option>
                          <option value="Bank Transfer">Bank Transfer</option>
                          <option value="DD">Demand Draft</option>
                          <option value="Online">Online Gateway</option>
                        </Select>
                      </div>
                      {(store.paymentMode !== 'Cash' && store.paymentMode !== 'Online') && (
                        <div className="col-span-2">
                          <label className="block text-xs font-medium text-gray-600 dark:text-slate-400 mb-1">Reference No (Cheque/UTR)</label>
                          <Input value={store.paymentReference} onChange={(e) => store.setPaymentReference(e.target.value)} />
                        </div>
                      )}
                      <div className="col-span-2 grid grid-cols-2 gap-4">
                         <div>
                          <label className="block text-xs font-medium text-gray-600 dark:text-slate-400 mb-1">Receipt Date</label>
                          <Input type="date" value={store.invoiceDate} onChange={(e) => store.setInvoiceDate(e.target.value)} />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-600 dark:text-slate-400 mb-1">Template Style</label>
                          <Select value={store.templateId} onChange={(e) => store.setTemplateId(e.target.value as any)}>
                            {TEMPLATES.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                          </Select>
                        </div>
                      </div>
                    </div>

                  </div>

                  <Button 
                    onClick={handleGenerate} 
                    disabled={isGenerating || (Number(store.paymentAmount) || 0) < 0 || (Number(store.paymentAmount) || 0) > store.netAmount}
                    className="w-full mt-6 bg-blue-600 hover:bg-blue-700 h-12 text-lg font-bold shadow-lg shadow-blue-500/30"
                  >
                    {isGenerating ? 'Generating...' : `Generate Receipt for ${formatINR(Number(store.paymentAmount) || 0)}`}
                  </Button>
                </section>
              )}
            </>
          )}
        </div>
        )}
      </div>

      {/* Right Pane: Live Preview & Actions */}
      <div className="flex-1 bg-slate-200 dark:bg-slate-950 flex flex-col items-center justify-center relative overflow-hidden">
        
        {!store.student || store.selectedItems.length === 0 ? (
          <div className="text-center text-gray-400 dark:text-slate-600 flex flex-col items-center">
            <FileText size={64} className="mb-4 opacity-20" />
            <p className="text-lg font-medium">Live Receipt Preview</p>
            <p className="text-sm mt-1">Select a student and fee items to see the preview here.</p>
          </div>
        ) : (
          <div className="w-full h-full flex flex-col">
            <div className="p-4 flex justify-end gap-2 bg-white/50 dark:bg-slate-900/50 backdrop-blur-md border-b border-gray-200 dark:border-slate-800 shadow-sm z-10">
              {generatedInvoiceId ? (
                 <ReceiptActions invoiceId={generatedInvoiceId} student={store.student} />
              ) : (
                <div className="text-sm font-medium text-amber-600 bg-amber-50 px-3 py-1.5 rounded-full flex items-center border border-amber-200 shadow-sm">
                  <span className="w-2 h-2 rounded-full bg-amber-500 mr-2 animate-pulse"></span> Preview Mode
                </div>
              )}
            </div>
            
            <div className="flex-1 overflow-auto p-8 flex justify-center custom-scrollbar">
              <ReceiptPreview 
                student={store.student}
                items={store.selectedItems}
                paymentAmount={Number(store.paymentAmount) || 0}
                paymentMode={store.paymentMode}
                paymentReference={store.paymentReference}
                invoiceDate={store.invoiceDate}
                templateId={store.templateId}
                generatedInvoiceId={generatedInvoiceId}
              />
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
