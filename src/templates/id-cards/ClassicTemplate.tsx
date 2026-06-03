import React from 'react';
import { AssetImage, AutoFitText } from '@/components/ui';
import { WatermarkLayer } from './WatermarkLayer';
import { IDCardTemplateProps } from './types';

export function ClassicTemplate({ student, school, config, qrCodeUrl, side }: IDCardTemplateProps) {
  const isLandscape = config.orientation === 'landscape';
  const dims = isLandscape ? 'w-[324px] h-[204px]' : 'w-[204px] h-[324px]';

  const cardStyle = {
    fontFamily: config.fontFamily || 'sans-serif',
    backgroundColor: config.cardBgColor || '#ffffff',
    color: config.textColor || '#000000',
    borderColor: config.showCardBorder ? (config.cardBorderColor || config.accentColor) : 'transparent',
    boxShadow: config.showShadow ? '0 10px 25px -5px rgba(0,0,0,0.1)' : 'none',
    borderWidth: config.showBorder ? '1px' : '0',
    borderStyle: 'solid',
  };

  const bgOpacity = config.bgOpacity !== undefined ? config.bgOpacity : 1;
  const containerClass = `relative overflow-hidden flex flex-col print:border-gray-300 ${dims}`;

  if (side === 'front') {
    return (
      <div id={`card-front-${student.id}`} className={containerClass} style={{ ...cardStyle, breakInside: 'avoid' }}>
        <div className="absolute inset-0 z-0" style={{ opacity: 1 - bgOpacity, backgroundColor: config.cardBgColor || '#fff' }}></div>
        <WatermarkLayer config={config} school={school} className="w-full h-full" />
        
        {/* Header */}
        <div className="border-b-2 p-2 text-center flex flex-col items-center shrink-0 relative z-10" style={{ borderColor: config.accentColor, backgroundColor: config.headerBgColor }}>
          <div className="flex items-center justify-center gap-2 w-full">
            {config.showLogo && school?.logo && <AssetImage src={school.logo} alt="Logo" className="object-contain" style={{ width: config.logoSize === 'sm' ? 24 : config.logoSize === 'lg' ? 40 : config.logoSize === 'xl' ? 48 : 32, height: 'auto' }} />}
            <div className="flex-1 min-w-0">
              <AutoFitText 
                text={school?.name || 'School Name'} 
                className={`font-bold uppercase leading-tight w-full ${isLandscape ? 'text-[14px]' : 'text-[11px]'}`}
                style={{ color: config.headerTextColor || config.primaryColor, fontWeight: config.fontWeight }}
              />
            </div>
          </div>
        </div>

        {/* Body */}
        <div className={`flex flex-1 z-10 w-full overflow-hidden ${isLandscape ? 'flex-row items-center justify-start px-4 gap-4' : 'flex-col items-center pt-2 px-2 gap-2'}`}>
          {config.showPhoto && (
            <div className={`border-2 bg-white overflow-hidden shrink-0 flex items-center justify-center`} style={{ borderColor: config.accentColor, width: config.photoSize === 'sm' ? 50 : config.photoSize === 'lg' ? 80 : config.photoSize === 'xl' ? 90 : 70, height: config.photoSize === 'sm' ? 65 : config.photoSize === 'lg' ? 100 : config.photoSize === 'xl' ? 115 : 90 }}>
              {student.photo ? (
                <AssetImage src={student.photo} alt={student.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-400 text-[10px]">Photo</div>
              )}
            </div>
          )}
          <div className={`flex flex-col flex-1 min-w-0 w-full ${isLandscape ? 'text-left items-start' : 'text-center items-center'} overflow-hidden`}>
            <AutoFitText text={student.name} className="uppercase tracking-wide mb-1" style={{ color: config.primaryColor, fontWeight: config.fontWeight }} />
            
            <table className="text-[10px] text-left w-full mx-auto mt-1" style={{ maxWidth: isLandscape ? '100%' : '160px', color: config.textColor }}>
              <tbody>
                <tr>
                  <td className="font-semibold py-0.5 w-[60px]" style={{ color: config.accentColor }}>Class</td>
                  <td className="font-bold">: {student.class_name} {student.section_name}</td>
                </tr>
                {config.showAdmNo && (
                  <tr>
                    <td className="font-semibold py-0.5" style={{ color: config.accentColor }}>Adm. No</td>
                    <td className="font-bold">: {student.admission_number}</td>
                  </tr>
                )}
                {config.showAcademicYear && (
                  <tr>
                    <td className="font-semibold py-0.5" style={{ color: config.accentColor }}>Session</td>
                    <td className="font-bold">: {student.academic_year}</td>
                  </tr>
                )}
                {config.showBloodGroup && student.blood_group && (
                  <tr>
                    <td className="font-semibold py-0.5" style={{ color: config.accentColor }}>B. Group</td>
                    <td className="font-bold text-red-600">: {student.blood_group}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          
          {isLandscape && config.showQRCode && qrCodeUrl && (
            <div className="shrink-0 ml-2 mt-2 border p-0.5 bg-white" style={{ borderColor: config.accentColor }}>
               <img src={qrCodeUrl} alt="QR" style={{ width: config.qrSize === 'sm' ? 40 : config.qrSize === 'lg' ? 70 : config.qrSize === 'xl' ? 80 : 50, height: config.qrSize === 'sm' ? 40 : config.qrSize === 'lg' ? 70 : config.qrSize === 'xl' ? 80 : 50 }} />
            </div>
          )}
        </div>

        {/* Footer */}
        {!isLandscape && config.showQRCode && qrCodeUrl && (
          <div className="absolute bottom-[30px] right-2 border p-0.5 bg-white z-10" style={{ borderColor: config.accentColor }}>
            <img src={qrCodeUrl} alt="QR" style={{ width: config.qrSize === 'sm' ? 32 : config.qrSize === 'lg' ? 56 : config.qrSize === 'xl' ? 64 : 40, height: config.qrSize === 'sm' ? 32 : config.qrSize === 'lg' ? 56 : config.qrSize === 'xl' ? 64 : 40 }} />
          </div>
        )}
        <div className="h-6 flex justify-center items-center text-[8px] font-semibold tracking-widest uppercase mt-auto z-10" style={{ backgroundColor: config.primaryColor, color: config.headerTextColor || '#fff' }}>
          Student Identity Card
        </div>
      </div>
    );
  }

  // Back Side
  return (
    <div id={`card-back-${student.id}`} className={containerClass} style={{ ...cardStyle, breakInside: 'avoid' }}>
      <div className="absolute inset-0 z-0" style={{ opacity: 1 - bgOpacity, backgroundColor: config.cardBgColor || '#fff' }}></div>
      <WatermarkLayer config={config} school={school} className="w-full h-full" />
      
      <div className={`flex-1 flex flex-col z-10 ${isLandscape ? 'p-4' : 'px-3 py-3'}`}>
        <h4 className="font-bold text-center uppercase border-b pb-1 mb-2 text-[10px]" style={{ color: config.primaryColor, borderColor: config.accentColor }}>
          Terms & Conditions
        </h4>
        
        <ul className="text-[7px] space-y-1 list-decimal pl-3 mb-2 flex-1" style={{ color: config.textColor }}>
          <li>This card is the property of {school?.name || 'the school'}.</li>
          <li>If found, please return it to the school address.</li>
          <li>Valid only for the academic year {student.academic_year}.</li>
        </ul>
        
        {config.showAddress && (
          <div className="text-[8px] text-center mb-2 font-medium" style={{ color: config.textColor }}>
            <span style={{ color: config.primaryColor }}>Address:</span> {school?.address || '-'}
          </div>
        )}

        <div className="flex justify-between items-end mt-auto pt-2 border-t" style={{ borderColor: config.accentColor, color: config.textColor }}>
          <div className="text-left">
            <div className="text-[8px] font-bold">Ph: {school?.phone || '-'}</div>
            {config.showParentNumber && (
              <div className="text-[8px] font-bold mt-1" style={{ color: config.primaryColor }}>Emerg: {student.parent_mobile}</div>
            )}
          </div>

          <div className="w-20 text-center">
            {config.showSignature && school?.signature && (
              <AssetImage src={school.signature} alt="Signature" className="mx-auto mb-0.5 object-contain" style={{ width: config.signatureSize === 'sm' ? 32 : config.signatureSize === 'lg' ? 64 : config.signatureSize === 'xl' ? 80 : 48, height: 'auto', maxHeight: 24 }} />
            )}
            <div className="border-t mx-auto w-16 pt-0.5" style={{ borderColor: config.textColor }}>
              <div className="text-[8px] italic" style={{ color: config.textColor }}>Principal</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
