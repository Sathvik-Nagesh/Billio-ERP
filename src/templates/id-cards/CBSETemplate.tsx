import React from 'react';
import { AssetImage, AutoFitText } from '@/components/ui';
import { WatermarkLayer } from './WatermarkLayer';
import { IDCardTemplateProps } from './types';

export function CBSETemplate({ student, school, config, qrCodeUrl, side }: IDCardTemplateProps) {
  const isLandscape = config.orientation === 'landscape';
  const dims = isLandscape ? 'w-[324px] h-[204px]' : 'w-[204px] h-[324px]';

  const cardStyle = {
    fontFamily: config.fontFamily || 'sans-serif',
    backgroundColor: config.cardBgColor || '#ffffff',
    color: config.textColor || '#000000',
    borderColor: config.showCardBorder ? (config.cardBorderColor || config.accentColor) : 'transparent',
    boxShadow: config.showShadow ? '0 10px 25px -5px rgba(0,0,0,0.1)' : 'none',
    borderWidth: config.showBorder ? '2px' : '0',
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
        <div className="p-2 text-center flex flex-col items-center relative z-10" style={{ backgroundColor: config.headerBgColor || config.primaryColor, color: config.headerTextColor || '#fff' }}>
          <div className="flex items-center justify-center gap-2 w-full">
            {config.showLogo && school?.logo && <AssetImage src={school.logo} alt="Logo" className="bg-white p-0.5 rounded-sm object-contain" style={{ width: config.logoSize === 'sm' ? 18 : config.logoSize === 'lg' ? 32 : config.logoSize === 'xl' ? 40 : 24, height: 'auto' }} />}
            <div className="flex-1 min-w-0">
              <AutoFitText 
                text={school?.name || 'School Name'} 
                className={`uppercase tracking-wide leading-tight w-full ${isLandscape ? 'text-[11px]' : 'text-[9px]'}`}
                style={{ fontWeight: config.fontWeight || 'bold' }}
              />
            </div>
          </div>
        </div>

        {/* Body */}
        <div className={`flex flex-1 z-10 ${isLandscape ? 'flex-row items-center px-4' : 'flex-col items-center pt-3'}`}>
          {config.showPhoto && (
            <div className={`border-2 bg-gray-100 overflow-hidden shrink-0`} style={{ borderColor: config.accentColor, width: config.photoSize === 'sm' ? 50 : config.photoSize === 'lg' ? 80 : config.photoSize === 'xl' ? 90 : 70, height: config.photoSize === 'sm' ? 65 : config.photoSize === 'lg' ? 100 : config.photoSize === 'xl' ? 115 : 85, marginRight: isLandscape ? 16 : 0, marginBottom: isLandscape ? 0 : 8 }}>
              {student.photo ? (
                <AssetImage src={student.photo} alt={student.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-400 text-[10px]">Photo</div>
              )}
            </div>
          )}

          <div className={`flex-1 min-w-0 ${isLandscape ? 'text-left' : 'text-center px-2 w-full'}`}>
            <AutoFitText text={student.name} className="text-[12px] uppercase mb-1" style={{ color: config.primaryColor, fontWeight: config.fontWeight || 'bold' }} />
            
            <table className={`text-[9px] text-left w-full mx-auto`} style={{ color: config.textColor }}>
              <tbody>
                <tr>
                  <td className="font-semibold py-0.5 w-[50px]" style={{ color: config.accentColor }}>Class</td>
                  <td className="font-bold">: {student.class_name} {student.section_name}</td>
                </tr>
                {config.showAdmNo && (
                  <tr>
                    <td className="font-semibold py-0.5" style={{ color: config.accentColor }}>Adm No</td>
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
                    <td className="font-semibold py-0.5" style={{ color: config.accentColor }}>Blood Grp</td>
                    <td className="font-bold text-red-600">: {student.blood_group}</td>
                  </tr>
                )}
                {config.showParentNumber && (
                  <tr>
                    <td className="font-semibold py-0.5" style={{ color: config.accentColor }}>Contact</td>
                    <td className="font-bold">: {student.parent_mobile}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          
          {isLandscape && config.showQRCode && qrCodeUrl && (
            <div className="shrink-0 ml-2">
               <img src={qrCodeUrl} alt="QR" className="border p-0.5" style={{ borderColor: config.accentColor, width: config.qrSize === 'sm' ? 40 : config.qrSize === 'lg' ? 70 : config.qrSize === 'xl' ? 80 : 50, height: config.qrSize === 'sm' ? 40 : config.qrSize === 'lg' ? 70 : config.qrSize === 'xl' ? 80 : 50 }} />
            </div>
          )}
        </div>

        {/* Footer */}
        {!isLandscape && config.showQRCode && qrCodeUrl && (
          <div className="absolute bottom-[28px] right-2 border p-0.5 bg-white z-10" style={{ borderColor: config.accentColor }}>
            <img src={qrCodeUrl} alt="QR" style={{ width: config.qrSize === 'sm' ? 32 : config.qrSize === 'lg' ? 56 : config.qrSize === 'xl' ? 64 : 40, height: config.qrSize === 'sm' ? 32 : config.qrSize === 'lg' ? 56 : config.qrSize === 'xl' ? 64 : 40 }} />
          </div>
        )}
        <div className="h-5 border-t flex items-center justify-center mt-auto z-10" style={{ backgroundColor: config.headerBgColor || config.primaryColor, borderColor: config.primaryColor }}>
          <span className="text-[7px] uppercase tracking-widest" style={{ color: config.headerTextColor || '#fff', fontWeight: config.fontWeight || 'bold' }}>Student ID Card</span>
        </div>
      </div>
    );
  }

  // Back Side
  return (
    <div id={`card-back-${student.id}`} className={containerClass} style={{ ...cardStyle, breakInside: 'avoid' }}>
      <div className="absolute inset-0 z-0" style={{ opacity: 1 - bgOpacity, backgroundColor: config.cardBgColor || '#fff' }}></div>
      <WatermarkLayer config={config} school={school} className="w-full h-full" />
      
      <div className="h-6 flex items-center justify-center shrink-0 z-10" style={{ backgroundColor: config.headerBgColor || config.primaryColor }}>
        <span className="text-[8px] uppercase tracking-wider" style={{ color: config.headerTextColor || '#fff', fontWeight: config.fontWeight || 'bold' }}>Important Information</span>
      </div>
      
      <div className={`flex-1 flex flex-col z-10 ${isLandscape ? 'p-4' : 'p-3'}`}>
        <ul className="text-[8px] list-disc pl-4 space-y-1 mb-2 flex-1" style={{ color: config.textColor }}>
          <li>This card is strictly for identification purposes.</li>
          <li>Loss of card must be reported to the school office immediately.</li>
          <li>Must be worn at all times within the school premises.</li>
        </ul>

        {config.showAddress && (
          <div className="text-[8px] text-center mb-2" style={{ color: config.textColor }}>
            <strong style={{ color: config.primaryColor }}>School Address:</strong><br/>
            {school?.address || '-'}
          </div>
        )}
        
        <div className="text-center text-[8px] font-bold mb-2" style={{ color: config.textColor }}>
          Contact: {school?.phone || '-'}
        </div>

        <div className="mt-auto pt-2 border-t flex justify-between items-end" style={{ borderColor: config.accentColor }}>
          <div className="w-16 text-center">
            {config.showSeal && school?.seal && (
              <AssetImage src={school.seal} alt="Seal" className="mx-auto opacity-50 object-contain" style={{ width: config.sealSize === 'sm' ? 24 : config.sealSize === 'lg' ? 48 : config.sealSize === 'xl' ? 64 : 40, height: 'auto', maxHeight: 40 }} />
            )}
            <div className="text-[7px] uppercase mt-0.5" style={{ color: config.accentColor }}>School Seal</div>
          </div>
          <div className="w-16 text-center">
            {config.showSignature && school?.signature && (
              <AssetImage src={school.signature} alt="Signature" className="mx-auto object-contain" style={{ width: config.signatureSize === 'sm' ? 32 : config.signatureSize === 'lg' ? 64 : config.signatureSize === 'xl' ? 80 : 48, height: 'auto', maxHeight: 24 }} />
            )}
            <div className="border-t mx-auto w-12 pt-0.5 mt-0.5" style={{ borderColor: config.primaryColor }}>
              <div className="text-[7px] uppercase font-bold" style={{ color: config.primaryColor }}>Principal</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
