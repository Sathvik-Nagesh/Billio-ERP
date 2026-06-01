import React from 'react';
import type { FeeInvoice, FeeInvoiceItem, SchoolSettings } from '@/types';
import { renderTemplate } from '@/templates';

interface Props {
  invoice: FeeInvoice;
  items: FeeInvoiceItem[];
  school: SchoolSettings;
  qrCodeDataUrl?: string;
}

export default function ReceiptPrintLayout({ invoice, items, school, qrCodeDataUrl }: Props) {
  // We render 2 copies for A4 (Office Copy and Student Copy)
  return (
    <div className="bg-white" style={{ width: '794px', height: '1122px', position: 'relative' }}>
      
      <div style={{ height: '561px', overflow: 'hidden' }}>
        {renderTemplate(invoice.template_id, {
          invoice,
          items,
          school,
          qrCodeDataUrl,
          pageNumber: 1,
          totalPages: 1
        })}
        <div className="absolute top-2 right-2 text-[10px] font-bold tracking-widest text-gray-400 rotate-90 origin-top-right uppercase">
          Office Copy
        </div>
      </div>

      <div className="w-full border-t border-dashed border-gray-400 absolute top-1/2 left-0 z-50"></div>

      <div style={{ height: '561px', overflow: 'hidden' }}>
        {renderTemplate(invoice.template_id, {
          invoice,
          items,
          school,
          qrCodeDataUrl,
          pageNumber: 1,
          totalPages: 1
        })}
        <div className="absolute bottom-2 right-2 text-[10px] font-bold tracking-widest text-gray-400 rotate-90 origin-bottom-right uppercase">
          Student Copy
        </div>
      </div>

    </div>
  );
}
