import React from 'react';
import type { ReceiptTemplateProps } from './types';
import { formatINR } from '@/lib/utils/currency';
import { format } from 'date-fns';
import { ReceiptWatermarkLayer } from './ReceiptWatermarkLayer';

export default function ModernTemplate({
  invoice,
  items,
  school,
  qrCodeDataUrl,
  pageNumber,
  totalPages,
}: ReceiptTemplateProps) {
  const accentColor = school.accent_color || '#2563eb';

  return (
    <div
      className="bg-white text-gray-900 relative"
      style={{
        width: '794px',
        minHeight: '1122px',
        fontFamily: "'Inter', sans-serif",
        padding: '40px',
        boxSizing: 'border-box',
      }}
    >
      {/* Background Watermark (Old style, keep or replace) */}
      {school.logo && (
        <div
          className="absolute inset-0 flex items-center justify-center opacity-5 pointer-events-none"
          style={{ zIndex: 0 }}
        >
          <img src={school.logo} alt="Watermark" className="w-96 h-96 object-contain" />
        </div>
      )}

      {/* New Dynamic Watermark Layer */}
      <ReceiptWatermarkLayer school={school} invoice={invoice} />

      <div className="relative z-10 flex flex-col h-full">
        {/* Header */}
        <div className="flex justify-between items-start border-b-2 pb-6" style={{ borderColor: accentColor }}>
          <div className="flex items-center gap-4 max-w-[60%]">
            {school.logo && (
              <img src={school.logo} alt="School Logo" className="w-20 h-20 object-contain" />
            )}
            <div>
              <h1 className="text-2xl font-bold text-gray-900 leading-tight">{school.name}</h1>
              <p className="text-sm text-gray-600 mt-1 whitespace-pre-wrap leading-snug">
                {school.address}
              </p>
              <p className="text-sm text-gray-600 mt-1">
                {school.phone && <span>Ph: {school.phone}</span>}
                {school.phone && school.email && <span className="mx-2">|</span>}
                {school.email && <span>{school.email}</span>}
              </p>
            </div>
          </div>
          <div className="text-right">
            <h2 className="text-3xl font-black uppercase tracking-wider" style={{ color: accentColor }}>
              FEE RECEIPT
            </h2>
            <div className="mt-2 text-sm">
              <p className="font-semibold text-gray-800">
                Receipt No: <span className="text-gray-600 font-normal">{invoice.receipt_number}</span>
              </p>
              <p className="font-semibold text-gray-800">
                Date: <span className="text-gray-600 font-normal">
                  {format(new Date(invoice.invoice_date), 'dd MMM yyyy')}
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Student Details Card */}
        <div className="mt-6 bg-gray-50 rounded-lg p-5 border border-gray-100">
          <div className="grid grid-cols-2 gap-y-3 gap-x-6">
            <div>
              <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">Student Name</p>
              <p className="font-bold text-gray-900 text-lg">{invoice.student_name}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">Class & Section</p>
              <p className="font-semibold text-gray-800">{invoice.class_name} {invoice.section_name ? `- ${invoice.section_name}` : ''}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">Admission Number</p>
              <p className="font-semibold text-gray-800">{invoice.admission_number}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">Academic Year</p>
              <p className="font-semibold text-gray-800">{invoice.academic_year}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">Parent Name</p>
              <p className="font-semibold text-gray-800">{invoice.parent_name || 'N/A'}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">Parent Mobile</p>
              <p className="font-semibold text-gray-800">{invoice.parent_mobile || 'N/A'}</p>
            </div>
          </div>
        </div>

        {/* Fee Table */}
        <div className="mt-8 flex-grow">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr>
                <th className="py-3 px-4 bg-gray-100 text-gray-700 font-semibold text-sm uppercase tracking-wider rounded-tl-lg">Sl No</th>
                <th className="py-3 px-4 bg-gray-100 text-gray-700 font-semibold text-sm uppercase tracking-wider">Fee Particulars</th>
                <th className="py-3 px-4 bg-gray-100 text-gray-700 font-semibold text-sm uppercase tracking-wider text-right rounded-tr-lg">Amount</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, index) => (
                <tr key={index} className="border-b border-gray-100">
                  <td className="py-3 px-4 text-gray-600">{index + 1}</td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-gray-900">{item.category_name}</div>
                    {item.term_name && <div className="text-xs text-gray-500">{item.term_name}</div>}
                  </td>
                  <td className="py-3 px-4 text-right text-gray-900 font-medium">
                    {formatINR(item.gross_amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totals Section */}
          <div className="mt-6 flex justify-end">
            <div className="w-80">
              <div className="flex justify-between py-2 border-b border-gray-100">
                <span className="text-gray-600">Gross Amount:</span>
                <span className="font-medium">{formatINR(invoice.gross_amount)}</span>
              </div>
              {invoice.concession_amount > 0 && (
                <div className="flex justify-between py-2 border-b border-gray-100 text-green-600">
                  <span>Concession/Scholarship:</span>
                  <span className="font-medium">-{formatINR(invoice.concession_amount)}</span>
                </div>
              )}
              <div className="flex justify-between py-3 border-b-2 border-gray-900">
                <span className="font-bold text-gray-900">Net Payable:</span>
                <span className="font-bold text-gray-900">{formatINR(invoice.net_amount)}</span>
              </div>
              <div className="flex justify-between py-2 text-gray-800">
                <span>Amount Paid Now:</span>
                <span className="font-bold">{formatINR(invoice.paid_amount)}</span>
              </div>
              {invoice.balance_due > 0 && (
                <div className="flex justify-between py-2 text-red-600 bg-red-50 px-2 rounded -mx-2 mt-1">
                  <span className="font-bold">Balance Due:</span>
                  <span className="font-bold">{formatINR(invoice.balance_due)}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer Area */}
        <div className="mt-8 grid grid-cols-2 gap-8 items-end">
          <div>
            <div className="inline-block bg-gray-100 px-3 py-1 rounded text-sm font-medium text-gray-800 mb-3">
              Payment Mode: {invoice.payment_mode}
              {invoice.payment_reference && ` (${invoice.payment_reference})`}
            </div>
            
            {qrCodeDataUrl && (
              <div className="mt-4">
                <p className="text-xs text-gray-500 font-medium uppercase tracking-wider mb-1">Scan to Pay via UPI</p>
                <img src={qrCodeDataUrl} alt="UPI QR Code" className="w-24 h-24 border p-1 rounded-lg" />
              </div>
            )}

            {school.bank_name && school.account_number && (
              <div className="mt-4 text-xs text-gray-500">
                <p className="font-semibold text-gray-700">Bank Details for Transfer:</p>
                <p>{school.bank_name}, A/c: {school.account_number}</p>
                <p>IFSC: {school.ifsc_code} | Branch: {school.branch}</p>
              </div>
            )}
          </div>
          
          <div className="text-right">
            {school.signature && (
              <img src={school.signature} alt="Signature" className="h-16 object-contain ml-auto mb-2" />
            )}
            {!school.signature && <div className="h-16"></div>}
            <div className="border-t border-gray-300 w-48 ml-auto pt-2">
              <p className="text-sm font-semibold text-gray-800">Authorized Signatory</p>
              <p className="text-xs text-gray-500">{school.name}</p>
            </div>
          </div>
        </div>

        {/* Bottom Note */}
        <div className="mt-6 text-center border-t border-gray-100 pt-4">
          <p className="text-xs text-gray-400">
            {school.terms_conditions || 'This is a computer generated receipt and does not require a physical signature.'}
          </p>
          {totalPages && totalPages > 1 && (
            <p className="text-xs text-gray-400 mt-1">Page {pageNumber} of {totalPages}</p>
          )}
        </div>
      </div>
    </div>
  );
}
