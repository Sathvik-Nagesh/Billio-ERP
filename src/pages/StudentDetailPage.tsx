import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '@/lib/api';
import type { Student, FeeInvoice, PaymentRecord } from '@/types';
import { Button } from '@/components/ui';
import { StatusBadge } from '@/components/ui/StatusBadge';
import ConcessionBadge from '@/components/fee/ConcessionBadge';
import { formatINR } from '@/lib/utils/currency';
import { format } from 'date-fns';
import {
  ArrowLeft, Edit, CreditCard, FileText, User, 
  MapPin, Phone, MessageCircle, Mail, Bus, Home,
  Calendar, Info, IndianRupee, X
} from 'lucide-react';
import ReceiptPreview from '@/components/receipt/ReceiptPreview';
import ReceiptActions from '@/components/receipt/ReceiptActions';
import { useAppStore } from '@/stores/useAppStore';

export default function StudentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [student, setStudent] = useState<Student | null>(null);
  const [invoices, setInvoices] = useState<FeeInvoice[]>([]);
  const [installments, setInstallments] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'overview' | 'fees'>('overview');
  const [isLoading, setIsLoading] = useState(true);

  // Viewing state
  const [viewingInvoice, setViewingInvoice] = useState<FeeInvoice | null>(null);
  const [viewingItems, setViewingItems] = useState<any[]>([]);
  const [isViewing, setIsViewing] = useState(false);
  const { academicYear } = useAppStore();

  useEffect(() => {
    async function loadData() {
      setIsLoading(true);
      try {
        if (!id) return;
        const [studentData, invoiceData, installmentData] = await Promise.all([
          api.students.get(Number(id)),
          api.invoices.list({ studentId: Number(id) }),
          api.studentInstallments.list(Number(id), academicYear)
        ]);
        setStudent(studentData);
        setInvoices(invoiceData);
        setInstallments(installmentData);
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, [id]);

  if (isLoading) return <div className="p-8 text-center">Loading student profile...</div>;
  if (!student) return <div className="p-8 text-center text-red-500">Student not found.</div>;

  const totalBilled = installments.reduce((sum, inst) => sum + (Number(inst.amount) || 0), 0);
  const totalPaid = installments.reduce((sum, inst) => sum + (Number(inst.paid_amount) || 0), 0);
  const totalBalance = installments.reduce((sum, inst) => sum + (Number(inst.balance_due) || 0), 0);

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
      console.error(error);
    }
  }

  return (
    <div className="p-6 w-full animate-in fade-in duration-300">
      
      {/* Action Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <Button variant="ghost" onClick={() => navigate('/students')} className="text-gray-600 hover:bg-gray-100">
          <ArrowLeft size={18} className="mr-2" /> Back to Directory
        </Button>
        <div className="flex gap-3 w-full sm:w-auto overflow-x-auto pb-2 sm:pb-0">
          <Button variant="outline" onClick={() => navigate(`/students/edit/${student.id}`)}>
            <Edit size={16} className="mr-2" /> Edit Profile
          </Button>
          <Button variant="outline" onClick={() => navigate(`/id-cards?studentId=${student.id}`)}>
            <CreditCard size={16} className="mr-2" /> ID Card
          </Button>
          <Button onClick={() => navigate(`/fee-collection?studentId=${student.id}`)} className="bg-blue-600 hover:bg-blue-700">
            <IndianRupee size={16} className="mr-2" /> Collect Fee
          </Button>
        </div>
      </div>

      {/* Profile Header Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 md:p-8 border border-gray-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row gap-8 items-start mb-6 relative overflow-hidden">
        
        {/* Decorative background element */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-blue-100/50 to-transparent dark:from-blue-900/20 rounded-bl-full pointer-events-none" />

        <div className="w-32 h-32 md:w-40 md:h-40 rounded-full border-4 border-white dark:border-slate-800 shadow-md bg-gray-100 dark:bg-slate-800 shrink-0 overflow-hidden relative z-10">
          {student.photo ? (
            <img src={student.photo} alt={student.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-400">
              <User size={64} />
            </div>
          )}
        </div>

        <div className="flex-1 w-full z-10">
          <div className="flex flex-wrap items-center gap-3 mb-2">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white tracking-tight">{student.name}</h1>
            <StatusBadge status={student.status} size="md" />
            {student.concession_amount > 0 && <ConcessionBadge amount={student.concession_amount} size="md" />}
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mt-6">
            <div>
              <p className="text-xs text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-1">Admission No</p>
              <p className="font-semibold text-gray-900 dark:text-white">{student.admission_number}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-1">Class & Section</p>
              <p className="font-semibold text-gray-900 dark:text-white">{student.class_name} {student.section_name && `- ${student.section_name}`}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-1">Roll No</p>
              <p className="font-semibold text-gray-900 dark:text-white">{student.roll_number || '--'}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-1">Academic Year</p>
              <p className="font-semibold text-gray-900 dark:text-white">{student.academic_year}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Layout */}
      <div className="flex flex-col lg:flex-row gap-6">
        
        {/* Left Column: Navigation / Summary */}
        <div className="lg:w-64 shrink-0 space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-sm">
            <div className="flex flex-col">
              <button 
                onClick={() => setActiveTab('overview')}
                className={`flex items-center px-4 py-3 text-sm font-medium transition-colors border-l-2 ${activeTab === 'overview' ? 'bg-blue-50 text-blue-700 border-blue-600 dark:bg-blue-900/20 dark:text-blue-400' : 'border-transparent text-gray-600 hover:bg-gray-50 dark:text-slate-400 dark:hover:bg-slate-800'}`}
              >
                <Info size={16} className="mr-3" /> Profile Overview
              </button>
              <button 
                onClick={() => setActiveTab('fees')}
                className={`flex items-center px-4 py-3 text-sm font-medium transition-colors border-l-2 ${activeTab === 'fees' ? 'bg-blue-50 text-blue-700 border-blue-600 dark:bg-blue-900/20 dark:text-blue-400' : 'border-transparent text-gray-600 hover:bg-gray-50 dark:text-slate-400 dark:hover:bg-slate-800'}`}
              >
                <FileText size={16} className="mr-3" /> Fee History
              </button>
            </div>
          </div>

          <div className="bg-gradient-to-b from-slate-50 to-white dark:from-slate-800 dark:to-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-5 shadow-sm">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-4 uppercase tracking-wider">Financial Summary</h3>
            <div className="space-y-4">
              <div>
                <p className="text-xs text-gray-500 dark:text-slate-400">Total Billed</p>
                <p className="text-lg font-semibold text-gray-900 dark:text-white">{formatINR(totalBilled)}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-slate-400">Total Paid</p>
                <p className="text-lg font-semibold text-emerald-600 dark:text-emerald-400">{formatINR(totalPaid)}</p>
              </div>
              <div className="pt-3 border-t border-gray-200 dark:border-slate-700">
                <p className="text-xs text-gray-500 dark:text-slate-400">Balance Due</p>
                <p className={`text-xl font-bold ${totalBalance > 0 ? 'text-red-600 dark:text-red-400' : 'text-gray-900 dark:text-white'}`}>
                  {formatINR(totalBalance)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Tab Content */}
        <div className="flex-1 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-6 shadow-sm min-h-[500px]">
          
          {activeTab === 'overview' && (
            <div className="space-y-8 animate-in fade-in">
              <section>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white border-b border-gray-100 dark:border-slate-800 pb-2 mb-4">Parent / Guardian Details</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="flex gap-3">
                    <User className="text-gray-400 shrink-0 mt-0.5" size={18} />
                    <div>
                      <p className="text-xs text-gray-500 uppercase">Name</p>
                      <p className="font-medium text-gray-900 dark:text-white">{student.parent_name || 'N/A'}</p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <Phone className="text-gray-400 shrink-0 mt-0.5" size={18} />
                    <div>
                      <p className="text-xs text-gray-500 uppercase">Primary Contact</p>
                      <p className="font-medium text-gray-900 dark:text-white">{student.parent_mobile || 'N/A'}</p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <MessageCircle className="text-green-500 shrink-0 mt-0.5" size={18} />
                    <div>
                      <p className="text-xs text-gray-500 uppercase">WhatsApp</p>
                      {student.parent_whatsapp ? (
                        <a href={`https://wa.me/91${student.parent_whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noreferrer" className="font-medium text-green-600 hover:underline">
                          {student.parent_whatsapp}
                        </a>
                      ) : (
                        <p className="font-medium text-gray-900 dark:text-white">N/A</p>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <Mail className="text-gray-400 shrink-0 mt-0.5" size={18} />
                    <div>
                      <p className="text-xs text-gray-500 uppercase">Email</p>
                      <p className="font-medium text-gray-900 dark:text-white">{student.parent_email || 'N/A'}</p>
                    </div>
                  </div>
                  <div className="flex gap-3 sm:col-span-2">
                    <MapPin className="text-gray-400 shrink-0 mt-0.5" size={18} />
                    <div>
                      <p className="text-xs text-gray-500 uppercase">Residential Address</p>
                      <p className="font-medium text-gray-900 dark:text-white whitespace-pre-wrap">{student.address || 'N/A'}</p>
                    </div>
                  </div>
                </div>
              </section>

              <section>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white border-b border-gray-100 dark:border-slate-800 pb-2 mb-4">Additional Information</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  <div className="flex gap-3">
                    <Calendar className="text-gray-400 shrink-0 mt-0.5" size={18} />
                    <div>
                      <p className="text-xs text-gray-500 uppercase">Date of Birth</p>
                      <p className="font-medium text-gray-900 dark:text-white">{student.date_of_birth ? format(new Date(student.date_of_birth), 'dd MMM yyyy') : 'N/A'}</p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <Bus className={student.transport_required ? "text-blue-500 shrink-0 mt-0.5" : "text-gray-400 shrink-0 mt-0.5"} size={18} />
                    <div>
                      <p className="text-xs text-gray-500 uppercase">Transport Facility</p>
                      <p className="font-medium text-gray-900 dark:text-white">{student.transport_required ? 'Required' : 'Not Required'}</p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <Home className={student.hostel_required ? "text-purple-500 shrink-0 mt-0.5" : "text-gray-400 shrink-0 mt-0.5"} size={18} />
                    <div>
                      <p className="text-xs text-gray-500 uppercase">Hostel Facility</p>
                      <p className="font-medium text-gray-900 dark:text-white">{student.hostel_required ? 'Required' : 'Not Required'}</p>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          )}

          {activeTab === 'fees' && (
            <div className="animate-in fade-in">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Fee Receipts History</h3>
              {invoices.length === 0 ? (
                <div className="text-center py-12 text-gray-500 dark:text-slate-400 bg-gray-50 dark:bg-slate-800/50 rounded-lg border border-dashed border-gray-300 dark:border-slate-700">
                  <FileText size={48} className="mx-auto mb-3 opacity-20" />
                  <p>No fee receipts found for this student.</p>
                  <Button onClick={() => navigate(`/fee-collection?studentId=${student.id}`)} className="mt-4" variant="outline">Generate First Receipt</Button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-gray-500 uppercase bg-gray-50 dark:bg-slate-800">
                      <tr>
                        <th className="px-4 py-3 font-medium rounded-tl-lg">Receipt No</th>
                        <th className="px-4 py-3 font-medium">Date</th>
                        <th className="px-4 py-3 font-medium text-right">Net Amt</th>
                        <th className="px-4 py-3 font-medium text-right">Paid</th>
                        <th className="px-4 py-3 font-medium text-right">Balance</th>
                        <th className="px-4 py-3 font-medium text-center">Status</th>
                        <th className="px-4 py-3 font-medium rounded-tr-lg"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                      {invoices.map((inv) => (
                        <tr key={inv.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                          <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">{inv.receipt_number}</td>
                          <td className="px-4 py-3 text-gray-500">{format(new Date(inv.invoice_date), 'dd MMM yyyy')}</td>
                          <td className="px-4 py-3 text-right font-medium">{formatINR(inv.net_amount)}</td>
                          <td className="px-4 py-3 text-right font-medium text-emerald-600 dark:text-emerald-400">{formatINR(inv.paid_amount)}</td>
                          <td className="px-4 py-3 text-right font-medium text-red-600 dark:text-red-400">{inv.balance_due > 0 ? formatINR(inv.balance_due) : '-'}</td>
                          <td className="px-4 py-3 text-center"><StatusBadge status={inv.status} /></td>
                          <td className="px-4 py-3 text-right flex items-center justify-end gap-2">
                            {inv.balance_due > 0 && student.parent_mobile && (
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="text-green-600 hover:text-green-700 hover:bg-green-50 rounded-full h-8 w-8"
                                onClick={() => {
                                  const text = encodeURIComponent(`Dear Parent,\nThis is a gentle reminder that fee dues of ${formatINR(inv.balance_due)} for your child ${student.name} (Receipt: ${inv.receipt_number}) are pending. Kindly clear the dues at the earliest.\n\nThank you.`);
                                  window.open(`https://wa.me/91${student.parent_mobile}?text=${text}`, '_blank');
                                }}
                                title="Send WhatsApp Reminder"
                              >
                                <MessageCircle size={16} />
                              </Button>
                            )}
                            <Button variant="ghost" size="sm" onClick={() => handleViewReceipt(inv.id)} className="text-blue-600 h-8 px-2">View</Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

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

// Need to import IndianRupee at top, but since it wasn't, let's fix it by adding it to lucide-react imports if it's missing, but it is standard. Wait, IndianRupee is available in lucide-react.
