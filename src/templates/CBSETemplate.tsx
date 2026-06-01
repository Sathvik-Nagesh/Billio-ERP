import React from 'react';
import type { ReceiptTemplateProps } from './types';
import { formatINR, amountToWords } from '@/lib/utils/currency';
import { format } from 'date-fns';

export default function CBSETemplate({
  invoice,
  items,
  school,
  qrCodeDataUrl,
}: ReceiptTemplateProps) {
  const accentColor = school.accent_color || '#0d9488'; // Teal

  return (
    <div
      className="bg-white text-gray-900 relative mx-auto"
      style={{
        width: '794px',
        minHeight: '1122px',
        fontFamily: "'Inter', sans-serif",
        padding: '30px',
        boxSizing: 'border-box',
      }}
    >
      <div className="border border-gray-400 p-1 h-full flex flex-col">
        <div className="border-2 border-gray-800 p-4 h-full flex flex-col">
          
          {/* Header */}
          <div className="flex justify-between items-center mb-4">
            {school.logo ? (
              <img src={school.logo} alt="Logo" className="w-20 h-20 object-contain" />
            ) : (
              <div className="w-20 h-20 bg-gray-100 flex items-center justify-center rounded">
                <span className="text-gray-400 text-xs">LOGO</span>
              </div>
            )}
            
            <div className="text-center flex-grow px-4">
              <h1 className="text-2xl font-black uppercase text-gray-900 tracking-wide">{school.name}</h1>
              <p className="text-sm font-medium mt-1">{school.address}</p>
              <div className="text-xs mt-1 flex justify-center gap-4 text-gray-700">
                {school.phone && <span>Ph: {school.phone}</span>}
                {school.email && <span>Email: {school.email}</span>}
                {school.website && <span>Web: {school.website}</span>}
              </div>
              {school.gstin && <p className="text-xs mt-1 font-bold text-gray-600">AFFILIATION/GSTIN: {school.gstin}</p>}
            </div>
            
            {/* Optional QR / Seal area on right top */}
            <div className="w-20"></div> 
          </div>

          <div 
            className="w-full text-center py-1.5 mb-6 text-white font-bold uppercase tracking-widest text-sm"
            style={{ backgroundColor: accentColor }}
          >
            FEE COLLECTION RECEIPT
          </div>

          {/* Reference block */}
          <div className="flex justify-between mb-6 text-sm">
            <div className="flex gap-4">
              <div className="flex">
                <div className="bg-gray-100 border border-gray-400 px-3 py-1 font-semibold">Receipt No</div>
                <div className="border border-gray-400 border-l-0 px-3 py-1 font-bold">{invoice.receipt_number}</div>
              </div>
              <div className="flex">
                <div className="bg-gray-100 border border-gray-400 px-3 py-1 font-semibold">Date</div>
                <div className="border border-gray-400 border-l-0 px-3 py-1">{format(new Date(invoice.invoice_date), 'dd-MMM-yyyy')}</div>
              </div>
            </div>
            <div className="flex">
                <div className="bg-gray-100 border border-gray-400 px-3 py-1 font-semibold">Academic Year</div>
                <div className="border border-gray-400 border-l-0 px-3 py-1">{invoice.academic_year}</div>
            </div>
          </div>

          {/* Student details */}
          <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm mb-6 bg-gray-50 p-4 border border-gray-300 rounded">
            <div className="flex border-b border-gray-300 pb-1">
              <span className="w-32 font-semibold text-gray-600">Student Name:</span>
              <span className="font-bold text-gray-900">{invoice.student_name}</span>
            </div>
            <div className="flex border-b border-gray-300 pb-1">
              <span className="w-32 font-semibold text-gray-600">Admission No:</span>
              <span className="font-bold text-gray-900">{invoice.admission_number}</span>
            </div>
            <div className="flex border-b border-gray-300 pb-1">
              <span className="w-32 font-semibold text-gray-600">Class & Section:</span>
              <span className="font-bold text-gray-900">{invoice.class_name} {invoice.section_name}</span>
            </div>
            <div className="flex border-b border-gray-300 pb-1">
              <span className="w-32 font-semibold text-gray-600">Parent Name:</span>
              <span className="font-bold text-gray-900">{invoice.parent_name || 'N/A'}</span>
            </div>
          </div>

          {/* Fee Table */}
          <div className="flex-grow">
            <table className="w-full border-collapse border border-gray-400 mb-2">
              <thead>
                <tr>
                  <th className="border border-gray-400 py-2 px-3 text-center w-12 bg-gray-100 text-sm">Sr.</th>
                  <th className="border border-gray-400 py-2 px-3 text-left bg-gray-100 text-sm">Description of Fees</th>
                  <th className="border border-gray-400 py-2 px-3 text-right w-40 bg-gray-100 text-sm">Amount (₹)</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {items.map((item, index) => (
                  <tr key={index}>
                    <td className="border-r border-gray-400 py-2 px-3 text-center text-gray-600">{index + 1}</td>
                    <td className="border-r border-gray-400 py-2 px-3">
                      <span className="font-semibold text-gray-900">{item.category_name}</span>
                      {item.term_name && <span className="text-gray-600 text-xs ml-2">({item.term_name})</span>}
                    </td>
                    <td className="py-2 px-3 text-right font-medium">{item.gross_amount.toFixed(2)}</td>
                  </tr>
                ))}
                
                {/* Filler */}
                <tr style={{ height: `${Math.max(0, 5 - items.length) * 32}px` }}>
                  <td className="border-r border-gray-400"></td>
                  <td className="border-r border-gray-400"></td>
                  <td></td>
                </tr>
              </tbody>
            </table>

            {/* Totals Box */}
            <div className="ml-auto w-80 border border-gray-400 mb-6 text-sm">
              <div className="flex justify-between px-3 py-1.5 border-b border-gray-200">
                <span className="font-semibold">Gross Total</span>
                <span>{invoice.gross_amount.toFixed(2)}</span>
              </div>
              {invoice.concession_amount > 0 && (
                <div className="flex justify-between px-3 py-1.5 border-b border-gray-200 text-red-700">
                  <span className="font-semibold">Less: Scholarship/Concession</span>
                  <span>-{invoice.concession_amount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between px-3 py-2 bg-gray-100 font-bold text-base border-b border-gray-400">
                <span>Net Payable</span>
                <span>{invoice.net_amount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between px-3 py-1.5 border-b border-gray-200">
                <span className="font-semibold">Amount Paid</span>
                <span>{invoice.paid_amount.toFixed(2)}</span>
              </div>
              {invoice.balance_due > 0 && (
                <div className="flex justify-between px-3 py-1.5 text-gray-700 font-bold">
                  <span>Balance Due</span>
                  <span>{invoice.balance_due.toFixed(2)}</span>
                </div>
              )}
            </div>
          </div>

          {/* Payment Details */}
          <div className="grid grid-cols-2 gap-4 mt-auto">
            <div>
              <div className="border border-gray-400 rounded p-3 bg-gray-50 text-xs mb-4">
                <p className="font-bold mb-1 border-b border-gray-300 pb-1">Payment Details</p>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <p><span className="text-gray-500">Mode:</span> {invoice.payment_mode}</p>
                  <p><span className="text-gray-500">Ref:</span> {invoice.payment_reference || 'N/A'}</p>
                  <p className="col-span-2"><span className="text-gray-500">Amount in words:</span> <br/><span className="font-semibold text-gray-900">Rupees {amountToWords(invoice.paid_amount)} Only</span></p>
                </div>
              </div>
              
              {qrCodeDataUrl && (
                <div className="flex items-end gap-2 text-xs">
                  <img src={qrCodeDataUrl} alt="UPI QR" className="w-16 h-16 border p-0.5" />
                  <span className="text-gray-500 pb-1">Scan & Pay</span>
                </div>
              )}
            </div>
            
            <div className="flex flex-col items-end justify-end">
              {school.signature ? (
                <img src={school.signature} alt="Signature" className="h-16 mb-2 object-contain" />
              ) : (
                <div className="h-16"></div>
              )}
              <div className="text-center w-48 border-t border-gray-800 pt-1">
                <p className="font-bold text-sm">Principal / Auth. Signatory</p>
                <p className="text-xs text-gray-500">{school.name}</p>
              </div>
            </div>
          </div>

          <div className="text-center mt-6 text-xs text-gray-500">
            {school.terms_conditions || 'This receipt is valid subject to realization of cheque/draft.'}
          </div>

        </div>
      </div>
    </div>
  );
}
