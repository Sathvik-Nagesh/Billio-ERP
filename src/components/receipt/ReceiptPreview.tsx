import React, { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { useSchoolStore } from '@/stores/useSchoolStore';
import type { Student, PaymentMode, TemplateId, FeeInvoiceItem } from '@/types';
import type { ReceiptLineItem } from '@/stores/useReceiptStore';
import { renderTemplate } from '@/templates';
import { ZoomIn, ZoomOut, Maximize, Printer } from 'lucide-react';
import { generateUPIQR } from '@/lib/utils/qrCode';

interface Props {
  student: Student;
  items: ReceiptLineItem[];
  paymentAmount: number;
  paymentMode: PaymentMode;
  paymentReference: string;
  invoiceDate: string;
  templateId: TemplateId;
  generatedInvoiceId: number | null;
}

export default function ReceiptPreview({
  student,
  items,
  paymentAmount,
  paymentMode,
  paymentReference,
  invoiceDate,
  templateId,
  generatedInvoiceId
}: Props) {
  const { school } = useSchoolStore();
  const [zoom, setZoom] = useState(0.85); // Default zoom slightly out to fit screen better
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string | undefined>(undefined);
  const [isInkSaver, setIsInkSaver] = useState(false);
  
  // Real invoice state if generated
  const [realInvoice, setRealInvoice] = useState<any>(null);
  const [realItems, setRealItems] = useState<FeeInvoiceItem[]>([]);

  useEffect(() => {
    async function loadReal() {
      if (generatedInvoiceId) {
        try {
          const inv = await api.invoices.get(generatedInvoiceId);
          const itms = await api.invoices.items(generatedInvoiceId);
          setRealInvoice(inv);
          setRealItems(itms);
        } catch (err) {
          console.error('Failed to load real invoice', err);
        }
      } else {
        setRealInvoice(null);
        setRealItems([]);
      }
    }
    loadReal();
  }, [generatedInvoiceId]);

  useEffect(() => {
    async function genQR() {
      if (school?.upi_id) {
        // use real invoice amount if available, otherwise form state
        const amt = realInvoice ? realInvoice.paid_amount : paymentAmount;
        if (amt > 0) {
          const qr = await generateUPIQR(school.upi_id, amt, school.name, `FEE_ADMN_${student.admission_number}_${student.academic_year}`);
          setQrCodeDataUrl(qr);
        } else {
          setQrCodeDataUrl(undefined);
        }
      }
    }
    genQR();
  }, [school, student, paymentAmount, realInvoice]);

  if (!school) return null;

  // Build the mock invoice for preview
  const gross = items.reduce((s, i) => s + i.gross_amount, 0);
  const conc = items.reduce((s, i) => s + i.concession_amount, 0);
  const net = items.reduce((s, i) => s + i.net_amount, 0);
  
  const mockInvoice = {
    receipt_number: 'PREVIEW-001',
    student_name: student.name,
    admission_number: student.admission_number,
    class_name: student.class_name || '',
    section_name: student.section_name || '',
    academic_year: student.academic_year,
    parent_name: student.parent_name || '',
    parent_mobile: student.parent_mobile || '',
    parent_whatsapp: student.parent_whatsapp || '',
    invoice_date: invoiceDate,
    gross_amount: gross,
    concession_amount: conc,
    net_amount: net,
    paid_amount: paymentAmount,
    balance_due: Math.max(0, net - paymentAmount),
    status: paymentAmount >= net ? 'paid' : (paymentAmount > 0 ? 'partial' : 'pending'),
    payment_mode: paymentMode,
    payment_reference: paymentReference
  };

  const invoiceToRender = realInvoice || mockInvoice;
  const itemsToRender = generatedInvoiceId ? realItems : items;

  return (
    <div className="relative group">
      <div 
        className={`bg-white shadow-2xl transition-all origin-top mx-auto ${isInkSaver ? 'grayscale' : ''}`}
        style={{ transform: `scale(${zoom})`, width: '794px' }}
      >
        {renderTemplate(templateId, {
          invoice: invoiceToRender as any,
          items: itemsToRender as any,
          school,
          qrCodeDataUrl,
          pageNumber: 1,
          totalPages: 1
        })}
      </div>
      
      {/* Zoom & Print Controls Overlay */}
      <div className="fixed bottom-6 right-6 flex items-center gap-1 bg-white/90 dark:bg-slate-800/90 backdrop-blur border border-gray-200 dark:border-slate-700 p-1.5 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity z-50">
        <button 
          onClick={() => setIsInkSaver(s => !s)} 
          className={`p-2 rounded-full transition-colors flex items-center gap-1 ${isInkSaver ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-400' : 'hover:bg-gray-100 dark:hover:bg-slate-700 text-gray-600 dark:text-gray-300'}`}
          title="Toggle Ink-Saver Mode (B&W)"
        >
          <Printer size={16} />
        </button>
        <div className="w-[1px] h-4 bg-gray-300 dark:bg-slate-600 mx-1"></div>
        <button onClick={() => setZoom(z => Math.max(0.4, z - 0.1))} className="p-2 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-full text-gray-600 dark:text-gray-300">
          <ZoomOut size={18} />
        </button>
        <span className="text-xs font-medium px-2 text-gray-700 dark:text-gray-200 min-w-[3rem] text-center">
          {Math.round(zoom * 100)}%
        </span>
        <button onClick={() => setZoom(z => Math.min(1.5, z + 0.1))} className="p-2 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-full text-gray-600 dark:text-gray-300">
          <ZoomIn size={18} />
        </button>
        <div className="w-[1px] h-4 bg-gray-300 dark:bg-slate-600 mx-1"></div>
        <button onClick={() => setZoom(0.85)} className="p-2 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-full text-gray-600 dark:text-gray-300">
          <Maximize size={16} />
        </button>
      </div>
    </div>
  );
}
