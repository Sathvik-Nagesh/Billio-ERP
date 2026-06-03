import React from 'react';
import { AssetImage, AutoFitText } from '@/components/ui';
import { WatermarkLayer } from './WatermarkLayer';
import { IDCardTemplateProps } from './types';

export function MinimalTemplate({ student, school, config, qrCodeUrl, side }: IDCardTemplateProps) {
  const isLandscape = config.orientation === 'landscape';
  const dims = isLandscape ? 'w-[324px] h-[204px]' : 'w-[204px] h-[324px]';

  const cardStyle = {
    fontFamily: config.fontFamily || 'sans-serif',
    borderColor: config.showCardBorder ? (config.cardBorderColor || config.accentColor) : 'transparent',
    backgroundColor: config.cardBgColor || config.primaryColor,
    boxShadow: config.showShadow ? '0 10px 25px -5px rgba(0,0,0,0.1)' : 'none',
    borderWidth: config.showBorder ? '1px' : '0',
    borderStyle: 'solid',
    color: config.textColor,
  };

  const bgOpacity = config.bgOpacity !== undefined ? config.bgOpacity : 1;
  const containerClass = `relative flex flex-col ${dims}`;

  if (side === 'front') {
    return (
      <div id={`card-front-${student.id}`} className={containerClass} style={{ ...cardStyle, breakInside: 'avoid' }}>
        <div className="absolute inset-0 z-0" style={{ opacity: 1 - bgOpacity, backgroundColor: config.cardBgColor || '#fff' }}></div>
        <WatermarkLayer config={config} school={school} className="w-full h-full opacity-50 grayscale" />
        
        {/* Header */}
        <div className="border-b p-2 flex items-center justify-between shrink-0 relative z-10" style={{ borderColor: config.accentColor, backgroundColor: config.headerBgColor || 'transparent' }}>
          <div className="flex items-center gap-2 flex-1 min-w-0">
            {config.showLogo && school?.logo && <AssetImage src={school.logo} alt="Logo" className="object-contain" style={{ width: config.logoSize === 'sm' ? 20 : config.logoSize === 'lg' ? 36 : config.logoSize === 'xl' ? 44 : 24, height: 'auto' }} />}
            <div className="flex-1 min-w-0">
              <AutoFitText 
                text={school?.name || 'School Name'} 
                className={`uppercase tracking-tighter w-full ${isLandscape ? 'text-[13px]' : 'text-[11px] leading-tight'}`}
                style={{ color: config.headerTextColor || config.textColor, fontWeight: config.fontWeight || '900' }}
              />
              <div className="text-[6px] tracking-widest uppercase" style={{ color: config.accentColor, opacity: 0.8 }}>Identity Card</div>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className={`flex flex-1 relative z-10 ${isLandscape ? 'flex-row items-center px-4' : 'flex-col items-center pt-3'}`}>
          {config.showPhoto && (
            <div className={`border bg-gray-50 shrink-0`} style={{ borderColor: config.accentColor, width: config.photoSize === 'sm' ? 50 : config.photoSize === 'lg' ? 85 : config.photoSize === 'xl' ? 95 : 75, height: config.photoSize === 'sm' ? 65 : config.photoSize === 'lg' ? 105 : config.photoSize === 'xl' ? 120 : 90, marginRight: isLandscape ? 16 : 0, marginBottom: isLandscape ? 12 : 12 }}>
              {student.photo ? (
                <AssetImage src={student.photo} alt={student.name} className="w-full h-full object-cover grayscale" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[10px]" style={{ color: config.accentColor, opacity: 0.5 }}>Photo</div>
              )}
            </div>
          )}

          <div className={`flex-1 min-w-0 ${isLandscape ? 'text-left' : 'text-center px-2 w-full'}`}>
            <AutoFitText text={student.name} className="text-[14px] tracking-tight mb-2" style={{ color: config.textColor, fontWeight: config.fontWeight || 'bold' }} />
            
            <table className={`text-[9px] text-left w-full mx-auto`}>
              <tbody>
                <tr>
                  <td className="uppercase tracking-wider py-0.5 w-[50px] text-[7px]" style={{ color: config.accentColor }}>Class</td>
                  <td className="font-medium">: {student.class_name} {student.section_name}</td>
                </tr>
                {config.showAdmNo && (
                  <tr>
                    <td className="uppercase tracking-wider py-0.5 text-[7px]" style={{ color: config.accentColor }}>Adm No</td>
                    <td className="font-medium">: {student.admission_number}</td>
                  </tr>
                )}
                {config.showAcademicYear && (
                  <tr>
                    <td className="uppercase tracking-wider py-0.5 text-[7px]" style={{ color: config.accentColor }}>Session</td>
                    <td className="font-medium">: {student.academic_year}</td>
                  </tr>
                )}
                {config.showBloodGroup && student.blood_group && (
                  <tr>
                    <td className="uppercase tracking-wider py-0.5 text-[7px]" style={{ color: config.accentColor }}>Blood</td>
                    <td className="font-bold">: {student.blood_group}</td>
                  </tr>
                )}
                {config.showParentNumber && (
                  <tr>
                    <td className="uppercase tracking-wider py-0.5 text-[7px]" style={{ color: config.accentColor }}>Contact</td>
                    <td className="font-medium">: {student.parent_mobile}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          
          {isLandscape && config.showQRCode && qrCodeUrl && (
            <div className="shrink-0 ml-2">
               <img src={qrCodeUrl} alt="QR" style={{ width: config.qrSize === 'sm' ? 40 : config.qrSize === 'lg' ? 70 : config.qrSize === 'xl' ? 80 : 56, height: config.qrSize === 'sm' ? 40 : config.qrSize === 'lg' ? 70 : config.qrSize === 'xl' ? 80 : 56 }} />
            </div>
          )}
        </div>

        {/* Footer */}
        {!isLandscape && config.showQRCode && qrCodeUrl && (
          <div className="absolute bottom-2 right-2 z-10">
            <img src={qrCodeUrl} alt="QR" style={{ width: config.qrSize === 'sm' ? 32 : config.qrSize === 'lg' ? 56 : config.qrSize === 'xl' ? 64 : 40, height: config.qrSize === 'sm' ? 32 : config.qrSize === 'lg' ? 56 : config.qrSize === 'xl' ? 64 : 40 }} />
          </div>
        )}
      </div>
    );
  }

  // Back Side
  return (
    <div id={`card-back-${student.id}`} className={containerClass} style={{ ...cardStyle, breakInside: 'avoid' }}>
      <div className="absolute inset-0 z-0" style={{ opacity: 1 - bgOpacity, backgroundColor: config.cardBgColor || '#fff' }}></div>
      <WatermarkLayer config={config} school={school} className="w-full h-full opacity-50 grayscale" />

      <div className={`flex-1 flex flex-col relative z-10 ${isLandscape ? 'p-4' : 'p-3'}`}>
        
        <div className="border-b pb-1 mb-2" style={{ borderColor: config.accentColor }}>
          <h4 className="uppercase tracking-widest text-[8px]" style={{ color: config.headerTextColor || config.textColor, fontWeight: config.fontWeight || 'bold' }}>Terms of Use</h4>
        </div>

        <ul className="text-[8px] list-none space-y-1 mb-2 flex-1" style={{ color: config.textColor }}>
          <li>1. Property of {school?.name || 'school'}.</li>
          <li>2. Please return to the school if found.</li>
          <li>3. Replacement incurs a fee.</li>
        </ul>

        {config.showAddress && (
          <div className="text-[8px] text-left mb-2">
            <span className="font-bold block text-[7px] uppercase tracking-wider" style={{ color: config.accentColor, opacity: 0.8 }}>Address</span>
            {school?.address || '-'}
          </div>
        )}

        <div className="mt-auto pt-2 flex justify-between items-end border-t" style={{ borderColor: config.accentColor }}>
          <div className="text-[8px] font-medium">
            <span className="font-bold block text-[7px] uppercase tracking-wider" style={{ color: config.accentColor, opacity: 0.8 }}>Phone</span>
            {school?.phone || '-'}
          </div>

          <div className="w-16 text-center">
            {config.showSignature && school?.signature && (
              <AssetImage src={school.signature} alt="Signature" className="mx-auto grayscale object-contain" style={{ width: config.signatureSize === 'sm' ? 32 : config.signatureSize === 'lg' ? 64 : config.signatureSize === 'xl' ? 80 : 48, height: 'auto', maxHeight: 24 }} />
            )}
            <div className="border-t mx-auto w-12 pt-0.5 mt-0.5" style={{ borderColor: config.accentColor }}>
              <div className="text-[7px] uppercase tracking-wider" style={{ color: config.textColor }}>Principal</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
