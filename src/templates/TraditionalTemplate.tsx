import React from 'react';
import type { ReceiptTemplateProps } from './types';
import { formatINR, amountToWords } from '@/lib/utils/currency';
import { format } from 'date-fns';
import { ReceiptWatermarkLayer } from './ReceiptWatermarkLayer';

export default function TraditionalTemplate({
  invoice,
  items,
  school,
  pageNumber,
  totalPages,
}: ReceiptTemplateProps) {
  return (
    <div
      className="bg-white text-black relative mx-auto"
      style={{
        width: '794px',
        minHeight: '1122px',
        fontFamily: "'Merriweather', serif",
        padding: '30px',
        boxSizing: 'border-box',
      }}
    >
      <ReceiptWatermarkLayer school={school} invoice={invoice} />
      <div className="border-4 border-black p-4 h-full flex flex-col relative z-10">
        
        {/* Header */}
        <div className="text-center mb-6 border-b-2 border-black pb-4">
          <div className="flex justify-center items-center gap-4 mb-2">
            {school.logo && (
              <img src={school.logo} alt="School Logo" className="w-16 h-16 object-contain" />
            )}
            <h1 className="text-3xl font-bold uppercase tracking-wide">{school.name}</h1>
            {school.logo && <div className="w-16"></div> /* balance */}
          </div>
          <p className="text-sm">{school.address}</p>
          <p className="text-sm">Phone: {school.phone} | Email: {school.email}</p>
          
          <div className="mt-4 inline-block border-2 border-black px-6 py-1 bg-gray-200">
            <h2 className="text-lg font-bold uppercase tracking-widest">Official Fee Receipt</h2>
          </div>
        </div>

        {/* Info Grid */}
        <div className="grid grid-cols-2 gap-4 mb-6 text-sm">
          <div className="border border-black p-2">
            <span className="font-bold">Receipt No:</span> {invoice.receipt_number}
          </div>
          <div className="border border-black p-2">
            <span className="font-bold">Date:</span> {format(new Date(invoice.invoice_date), 'dd/MM/yyyy')}
          </div>
          
          <div className="border border-black p-2 col-span-2 grid grid-cols-2 gap-2">
            <div><span className="font-bold">Student Name:</span> {invoice.student_name}</div>
            <div><span className="font-bold">Admission No:</span> {invoice.admission_number}</div>
            <div><span className="font-bold">Class & Section:</span> {invoice.class_name} {invoice.section_name}</div>
            <div><span className="font-bold">Academic Year:</span> {invoice.academic_year}</div>
            <div><span className="font-bold">Parent Name:</span> {invoice.parent_name || 'N/A'}</div>
            <div><span className="font-bold">Payment Mode:</span> {invoice.payment_mode} {invoice.payment_reference ? `(${invoice.payment_reference})` : ''}</div>
          </div>
        </div>

        {/* Fee Table */}
        <div className="flex-grow">
          <table className="w-full border-collapse border border-black mb-4">
            <thead>
              <tr className="bg-gray-200">
                <th className="border border-black py-2 px-2 text-center w-12">S.No.</th>
                <th className="border border-black py-2 px-2 text-left">Particulars</th>
                <th className="border border-black py-2 px-2 text-right w-32">Amount (Rs.)</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, index) => (
                <tr key={index}>
                  <td className="border border-black py-2 px-2 text-center">{index + 1}</td>
                  <td className="border border-black py-2 px-2">
                    {item.category_name} {item.term_name ? ` - ${item.term_name}` : ''}
                  </td>
                  <td className="border border-black py-2 px-2 text-right">{item.gross_amount.toFixed(2)}</td>
                </tr>
              ))}
              
              {/* Empty rows filler if needed */}
              {items.length < 5 && Array.from({ length: 5 - items.length }).map((_, i) => (
                <tr key={`empty-${i}`}>
                  <td className="border border-black py-4 px-2"></td>
                  <td className="border border-black py-4 px-2"></td>
                  <td className="border border-black py-4 px-2"></td>
                </tr>
              ))}
              
              <tr className="font-bold bg-gray-100">
                <td colSpan={2} className="border border-black py-2 px-2 text-right">Gross Total</td>
                <td className="border border-black py-2 px-2 text-right">{invoice.gross_amount.toFixed(2)}</td>
              </tr>
              {invoice.concession_amount > 0 && (
                <tr className="font-bold bg-gray-100">
                  <td colSpan={2} className="border border-black py-2 px-2 text-right">Less: Concession/Scholarship</td>
                  <td className="border border-black py-2 px-2 text-right">-{invoice.concession_amount.toFixed(2)}</td>
                </tr>
              )}
              <tr className="font-bold bg-gray-200 text-lg">
                <td colSpan={2} className="border border-black py-2 px-2 text-right">Net Amount Payable</td>
                <td className="border border-black py-2 px-2 text-right">{invoice.net_amount.toFixed(2)}</td>
              </tr>
              <tr className="font-bold">
                <td colSpan={2} className="border border-black py-2 px-2 text-right">Amount Paid</td>
                <td className="border border-black py-2 px-2 text-right">{invoice.paid_amount.toFixed(2)}</td>
              </tr>
              {invoice.balance_due > 0 && (
                <tr className="font-bold">
                  <td colSpan={2} className="border border-black py-2 px-2 text-right">Balance Due</td>
                  <td className="border border-black py-2 px-2 text-right">{invoice.balance_due.toFixed(2)}</td>
                </tr>
              )}
            </tbody>
          </table>

          <div className="border border-black p-2 font-bold mb-8">
            Rupees in words: {amountToWords(invoice.paid_amount)} Only.
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-between items-end mt-12 mb-4">
          <div className="text-center w-48">
            <div className="border-b border-black mb-1 h-8"></div>
            <p className="text-sm">Cashier / Clerk</p>
          </div>
          
          <div className="text-center w-48">
            {school.signature ? (
              <img src={school.signature} alt="Signature" className="h-16 mx-auto mb-1 object-contain" />
            ) : (
              <div className="h-16 border-b border-black mb-1 w-full"></div>
            )}
            <p className="text-sm font-bold">Authorized Signatory</p>
            <p className="text-xs">{school.name}</p>
          </div>
        </div>

        {school.terms_conditions && (
          <div className="text-xs text-center border-t border-black pt-2 mt-4">
            {school.terms_conditions}
          </div>
        )}
      </div>
    </div>
  );
}
