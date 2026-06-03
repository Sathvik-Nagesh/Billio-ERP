import React, { useState } from 'react';
import { Printer, Download, MessageCircle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui';
import type { FeeInvoice, Student, SchoolSettings } from '@/types';
import type { ReceiptLineItem } from '@/stores/useReceiptStore';
import { formatWhatsAppReminder } from '@/lib/utils/installments';
import { api } from '@/lib/api';
import html2pdf from 'html2pdf.js';
import { createRoot } from 'react-dom/client';
import ReceiptPrintLayout from './ReceiptPrintLayout';
import { useSchoolStore } from '@/stores/useSchoolStore';
import { generateUPIQR } from '@/lib/utils/qrCode';
import { toast } from 'sonner';

interface Props {
  invoiceId: number;
  student: Student;
}

export default function ReceiptActions({ invoiceId, student }: Props) {
  const [isPrinting, setIsPrinting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const { school } = useSchoolStore();

  const handlePrint = () => {
    window.print();
  };

  const generatePDF = async () => {
    if (!school) return;
    setIsExporting(true);
    
    let container: HTMLDivElement | null = null;
    let root: any = null;

    try {
      const invoice = await api.invoices.get(invoiceId);
      if (!invoice) throw new Error('Invoice not found');
      const items = await api.invoices.items(invoiceId);
      let qrCodeDataUrl = undefined;
      
      if (school.upi_id && invoice.paid_amount > 0) {
        qrCodeDataUrl = await generateUPIQR(school.upi_id, invoice.paid_amount, school.name, `Fee ${student.admission_number}`);
      }

      container = document.createElement('div');
      container.style.position = 'absolute';
      container.style.left = '-9999px';
      document.body.appendChild(container);

      root = createRoot(container);
      root.render(
        <ReceiptPrintLayout
          invoice={invoice}
          items={items}
          school={school}
          qrCodeDataUrl={qrCodeDataUrl}
        />
      );

      await new Promise(resolve => setTimeout(resolve, 500));

      const opt = {
        margin: 0,
        filename: `Receipt_${invoice.receipt_number}.pdf`,
        image: { type: 'jpeg' as const, quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, logging: false },
        jsPDF: { unit: 'px', format: [794, 1122] as [number, number], orientation: 'portrait' as const }
      };

      await html2pdf().set(opt).from(container).save();

    } catch (err) {
      console.error('Failed to generate PDF', err);
      toast.error('Failed to generate PDF');
    } finally {
      setIsExporting(false);
      if (root) {
        try { root.unmount(); } catch (e) { console.warn(e); }
      }
      if (container && document.body.contains(container)) {
        document.body.removeChild(container);
      }
    }
  };

  const handleWhatsApp = async () => {
    if (!student.parent_whatsapp) {
      toast.error("No WhatsApp number found for this student's parent.");
      return;
    }
    
    try {
      const invoice = await api.invoices.get(invoiceId);
      if (!invoice) throw new Error('Invoice not found');
      const templates = await api.reminders.list();
      const template = templates.find(t => t.type === 'whatsapp' && t.is_active === 1);
      
      let messageText = `Dear ${student.parent_name}, Fee receipt ${invoice.receipt_number} for ₹${invoice.paid_amount} has been generated successfully.`;
      
      if (template) {
        messageText = formatWhatsAppReminder(template.template_text, {
          student_name: student.name,
          parent_name: student.parent_name,
          amount: invoice.paid_amount.toString(),
          due_date: invoice.invoice_date,
          school_name: school?.name || '',
          class: student.class_name || '',
          receipt_number: invoice.receipt_number
        });
      }

      const phone = student.parent_whatsapp.replace(/\D/g, '');
      const url = `https://wa.me/91${phone}?text=${encodeURIComponent(messageText)}`;
      
      if (window.api?.app?.openExternal) {
        await window.api.app.openExternal(url);
      } else {
        window.open(url, '_blank');
      }
    } catch (err) {
      console.error('Failed to send WhatsApp', err);
    }
  };

  return (
    <div className="flex gap-2 items-center">
      <div className="bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-full text-sm font-bold flex items-center gap-1 border border-emerald-200 shadow-sm mr-2 animate-in slide-in-from-right">
        <Check size={16} /> Generated
      </div>
      
      <Button 
        onClick={handlePrint} 
        disabled={isPrinting}
        className="bg-blue-600 hover:bg-blue-700 text-white shadow-sm"
      >
        {isPrinting ? <RefreshCw className="animate-spin mr-2" size={16} /> : <Printer size={16} className="mr-2" />}
        Print
      </Button>
      
      <Button 
        variant="outline"
        onClick={generatePDF} 
        disabled={isExporting}
        className="bg-white text-gray-700 hover:bg-gray-50 border-gray-300 shadow-sm"
      >
        {isExporting ? <RefreshCw className="animate-spin mr-2" size={16} /> : <Download size={16} className="mr-2" />}
        PDF
      </Button>
      
      <Button 
        onClick={handleWhatsApp}
        className="bg-green-600 hover:bg-green-700 text-white shadow-sm"
      >
        <MessageCircle size={16} className="mr-2" /> WhatsApp
      </Button>
    </div>
  );
}

const Check = ({size, className}: {size: number, className?: string}) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <polyline points="20 6 9 17 4 12"></polyline>
  </svg>
)
