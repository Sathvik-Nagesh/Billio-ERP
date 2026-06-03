import React from 'react';
import { AssetImage, AutoFitText } from '@/components/ui';
import { WatermarkLayer } from './WatermarkLayer';
import { IDCardTemplateProps } from './types';

export function PremiumTemplate({ student, school, config, qrCodeUrl, side }: IDCardTemplateProps) {
  const isLandscape = config.orientation === 'landscape';
  const dims = isLandscape ? 'w-[324px] h-[204px]' : 'w-[204px] h-[324px]';

  const cardStyle = {
    fontFamily: config.fontFamily || 'sans-serif',
    backgroundColor: config.cardBgColor || config.primaryColor, // Dark background
    color: config.textColor, // Light text for dark bg
    borderColor: config.showCardBorder ? (config.cardBorderColor || config.accentColor) : 'transparent',
    boxShadow: config.showShadow ? '0 10px 25px -5px rgba(0,0,0,0.5)' : 'none',
    borderWidth: config.showBorder ? '1px' : '0',
    borderStyle: 'solid',
  };

  const bgOpacity = config.bgOpacity !== undefined ? config.bgOpacity : 1;
  const containerClass = `relative rounded-xl overflow-hidden flex flex-col print:shadow-none ${dims}`;

  if (side === 'front') {
    return (
      <div id={`card-front-${student.id}`} className={containerClass} style={{ ...cardStyle, breakInside: 'avoid' }}>
        <div className="absolute inset-0 z-0" style={{ opacity: 1 - bgOpacity, backgroundColor: config.cardBgColor || config.primaryColor }}></div>
        {/* Abstract Background Design */}
        <div className="absolute top-0 right-0 w-32 h-32 rounded-full blur-3xl opacity-20 transform translate-x-10 -translate-y-10 z-0" style={{ backgroundColor: config.accentColor }} />
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-blue-500 rounded-full blur-3xl opacity-20 transform -translate-x-10 translate-y-10 z-0" style={{ backgroundColor: config.textColor }} />
        <WatermarkLayer config={config} school={school} className="w-full h-full opacity-30" />

        {/* Header */}
        <div className="p-3 text-center flex flex-col items-center shrink-0 relative z-10 border-b" style={{ borderColor: 'rgba(255,255,255,0.1)', backgroundColor: config.headerBgColor || 'transparent' }}>
          <div className="flex items-center justify-center gap-2 w-full">
            {config.showLogo && school?.logo && <AssetImage src={school.logo} alt="Logo" className="bg-white/10 p-0.5 rounded-md backdrop-blur-sm object-contain" style={{ width: config.logoSize === 'sm' ? 20 : config.logoSize === 'lg' ? 36 : config.logoSize === 'xl' ? 44 : 28, height: 'auto' }} />}
            <div className="flex-1 min-w-0">
              <AutoFitText 
                text={school?.name || 'School Name'} 
                className={`tracking-widest uppercase leading-tight w-full ${isLandscape ? 'text-[11px]' : 'text-[9px]'}`}
                style={{ color: config.headerTextColor || config.accentColor, fontWeight: config.fontWeight || 'bold' }}
              />
            </div>
          </div>
        </div>

        {/* Body */}
        <div className={`flex flex-1 relative z-10 ${isLandscape ? 'flex-row items-center px-4' : 'flex-col items-center pt-3'}`}>
          {config.showPhoto && (
            <div className={`rounded-xl border-2 bg-slate-800 overflow-hidden shrink-0 shadow-lg`} style={{ borderColor: config.accentColor, width: config.photoSize === 'sm' ? 50 : config.photoSize === 'lg' ? 85 : config.photoSize === 'xl' ? 95 : 75, height: config.photoSize === 'sm' ? 65 : config.photoSize === 'lg' ? 105 : config.photoSize === 'xl' ? 120 : 90, marginRight: isLandscape ? 20 : 0, marginBottom: isLandscape ? 0 : 12 }}>
              {student.photo ? (
                <AssetImage src={student.photo} alt={student.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[10px]" style={{ color: config.textColor, opacity: 0.5 }}>Photo</div>
              )}
            </div>
          )}

          <div className={`flex-1 min-w-0 ${isLandscape ? 'text-left' : 'text-center px-2 w-full'}`}>
            <AutoFitText text={student.name} className="text-[14px] tracking-wide uppercase mb-1" style={{ color: config.textColor, fontWeight: config.fontWeight || 'bold' }} />
            <div className="text-[9px] font-bold tracking-wider uppercase mb-2" style={{ color: config.accentColor }}>
              Class {student.class_name} {student.section_name}
            </div>
            
            <table className={`text-[9px] text-left w-full mx-auto`} style={{ color: config.textColor }}>
              <tbody>
                {config.showAdmNo && (
                  <tr>
                    <td className="font-medium py-0.5 w-[50px]" style={{ opacity: 0.7 }}>ID No</td>
                    <td className="font-medium">: {student.admission_number}</td>
                  </tr>
                )}
                {config.showAcademicYear && (
                  <tr>
                    <td className="font-medium py-0.5" style={{ opacity: 0.7 }}>Session</td>
                    <td className="font-medium">: {student.academic_year}</td>
                  </tr>
                )}
                {config.showBloodGroup && student.blood_group && (
                  <tr>
                    <td className="font-medium py-0.5" style={{ opacity: 0.7 }}>Blood Grp</td>
                    <td className="font-bold text-red-400">: {student.blood_group}</td>
                  </tr>
                )}
                {config.showParentNumber && (
                  <tr>
                    <td className="font-medium py-0.5" style={{ opacity: 0.7 }}>Contact</td>
                    <td className="font-medium">: {student.parent_mobile}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          
          {isLandscape && config.showQRCode && qrCodeUrl && (
            <div className="shrink-0 ml-2 bg-white p-1 rounded-lg shadow-lg">
               <img src={qrCodeUrl} alt="QR" style={{ width: config.qrSize === 'sm' ? 40 : config.qrSize === 'lg' ? 70 : config.qrSize === 'xl' ? 80 : 56, height: config.qrSize === 'sm' ? 40 : config.qrSize === 'lg' ? 70 : config.qrSize === 'xl' ? 80 : 56 }} />
            </div>
          )}
        </div>

        {/* Footer */}
        {!isLandscape && config.showQRCode && qrCodeUrl && (
          <div className="absolute bottom-3 right-3 bg-white p-1 rounded-lg shadow-lg z-10">
            <img src={qrCodeUrl} alt="QR" style={{ width: config.qrSize === 'sm' ? 32 : config.qrSize === 'lg' ? 56 : config.qrSize === 'xl' ? 64 : 40, height: config.qrSize === 'sm' ? 32 : config.qrSize === 'lg' ? 56 : config.qrSize === 'xl' ? 64 : 40 }} />
          </div>
        )}
      </div>
    );
  }

  // Back Side
  return (
    <div id={`card-back-${student.id}`} className={containerClass} style={{ ...cardStyle, breakInside: 'avoid' }}>
      <div className="absolute inset-0 z-0" style={{ opacity: 1 - bgOpacity, backgroundColor: config.cardBgColor || config.primaryColor }}></div>
      <div className="absolute top-0 right-0 w-32 h-32 rounded-full blur-3xl opacity-10 transform translate-x-10 -translate-y-10 z-0" style={{ backgroundColor: config.accentColor }} />
      <WatermarkLayer config={config} school={school} className="w-full h-full opacity-30" />
      
      <div className={`flex-1 flex flex-col relative z-10 ${isLandscape ? 'p-5' : 'p-4'}`}>
        <h4 className="text-center uppercase tracking-widest mb-3 text-[10px]" style={{ color: config.headerTextColor || config.accentColor, fontWeight: config.fontWeight || 'bold' }}>
          Important Instructions
        </h4>
        
        <ul className="text-[8px] list-none space-y-1.5 mb-3 flex-1 text-center" style={{ color: config.textColor, opacity: 0.8 }}>
          <li>This card is non-transferable.</li>
          <li>If found, please return to the school address.</li>
          <li>A fee will be charged for a replacement card.</li>
        </ul>

        {config.showAddress && (
          <div className="text-[8px] text-center mb-3 border-t pt-2" style={{ color: config.textColor, borderColor: 'rgba(255,255,255,0.1)' }}>
            <span className="block mb-0.5" style={{ color: config.accentColor, opacity: 0.8 }}>Address</span>
            {school?.address || '-'}
          </div>
        )}

        <div className="mt-auto pt-2 flex justify-between items-end">
          <div className="w-16 text-center">
            {config.showSeal && school?.seal && (
              <AssetImage src={school.seal} alt="Seal" className="opacity-30 invert mx-auto object-contain" style={{ width: config.sealSize === 'sm' ? 24 : config.sealSize === 'lg' ? 48 : config.sealSize === 'xl' ? 64 : 40, height: 'auto', maxHeight: 40 }} />
            )}
            <div className="text-[7px] uppercase mt-0.5 tracking-wider" style={{ color: config.textColor, opacity: 0.5 }}>School Seal</div>
          </div>
          
          <div className="text-center text-[8px] font-medium" style={{ color: config.textColor, opacity: 0.8 }}>
            {school?.phone || '-'}
          </div>

          <div className="w-16 text-center">
            {config.showSignature && school?.signature && (
              <AssetImage src={school.signature} alt="Signature" className="invert mx-auto object-contain" style={{ width: config.signatureSize === 'sm' ? 32 : config.signatureSize === 'lg' ? 64 : config.signatureSize === 'xl' ? 80 : 48, height: 'auto', maxHeight: 24 }} />
            )}
            <div className="border-t mx-auto w-12 pt-0.5 mt-0.5" style={{ borderColor: 'rgba(255,255,255,0.2)' }}>
              <div className="text-[7px] uppercase tracking-wider" style={{ color: config.textColor, opacity: 0.8 }}>Principal</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
