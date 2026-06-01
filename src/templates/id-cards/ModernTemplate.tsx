import React from 'react';
import { IDCardTemplateProps } from './types';
import { AssetImage, AutoFitText } from '@/components/ui';
import { WatermarkLayer } from './WatermarkLayer';
import { format } from 'date-fns';

export function ModernTemplate({ student, school, config, qrCodeUrl, side }: IDCardTemplateProps) {
  const isPortrait = config.orientation === 'portrait';
  
  const containerClass = isPortrait ? 'w-[204px] h-[324px]' : 'w-[324px] h-[204px]';
  const innerClass = isPortrait ? 'flex-col' : 'flex-row items-stretch';
  const headerClass = isPortrait ? 'px-3 py-2 flex flex-col items-center' : 'px-3 py-2 flex flex-col items-center w-[100px] border-r border-gray-200 shrink-0';
  const contentClass = isPortrait ? 'p-3 flex-1 flex flex-col items-center' : 'p-3 flex-1 flex flex-row items-center gap-4';

  const logoSizes = { sm: 'h-6', md: 'h-8', lg: 'h-10', xl: 'h-12' };
  const photoSizesPortrait = { sm: 'w-14 h-14', md: 'w-16 h-16', lg: 'w-20 h-20', xl: 'w-24 h-24' };
  const photoSizesLandscape = { sm: 'w-16 h-16', md: 'w-20 h-20', lg: 'w-24 h-24', xl: 'w-28 h-28' };
  const photoClass = isPortrait ? photoSizesPortrait[config.photoSize] : photoSizesLandscape[config.photoSize];
  
  const schoolNameSizes = { xs: 'text-[8px]', sm: 'text-[10px]', base: 'text-[12px]', lg: 'text-[14px]', xl: 'text-[16px]' };
  const studentNameSizes = { xs: 'text-[10px]', sm: 'text-[12px]', base: 'text-[14px]', lg: 'text-[16px]', xl: 'text-[18px]' };
  const detailSizes = { xs: 'text-[8px]', sm: 'text-[9px]', base: 'text-[10px]', lg: 'text-[11px]', xl: 'text-[12px]' };

  const shadowStyle = config.showTextShadow ? { textShadow: '0 1px 2px rgba(0,0,0,0.3)' } : {};

  // For the container styling
  const cardStyle: React.CSSProperties = {
    backgroundColor: config.cardBgColor,
    color: config.textColor,
    fontFamily: config.fontFamily,
    borderColor: config.showCardBorder ? config.cardBorderColor : 'transparent',
    borderWidth: config.showCardBorder ? '1px' : '0',
    borderStyle: 'solid',
  };

  // Convert opacity 0-100 to rgba background if possible, or just apply opacity to a wrapper
  const bgOpacity = (config.cardBgOpacity ?? 100) / 100;

  if (side === 'front') {
    return (
      <div 
        className={`${containerClass} flex bg-white relative overflow-hidden box-border`}
        style={cardStyle}
      >
        <div className="absolute inset-0 z-0 bg-white" style={{ opacity: 1 - bgOpacity }}></div>
        <WatermarkLayer config={config} school={school} className="w-full h-full" />
        
        <div className={`relative z-10 w-full h-full flex ${innerClass}`}>
          {/* Header */}
          <div 
            className={`${headerClass} text-center relative overflow-hidden`}
            style={{ backgroundColor: config.headerBgColor, color: config.headerTextColor }}
          >
            {config.showLogo && school.logo && (
              <div className="bg-white p-0.5 rounded-full mb-1 shrink-0">
                <AssetImage src={school.logo} alt="Logo" className={`${logoSizes[config.logoSize]} w-auto object-contain`} />
              </div>
            )}
            <AutoFitText text={school.name || 'School Name'} className={`font-${config.fontWeight} leading-tight mb-0.5`} style={shadowStyle} minFontSize={6} maxFontSize={parseInt(schoolNameSizes[config.schoolNameSize].match(/\d+/)?.[0] || '12')} />
            {school.address && <p className={`text-[6px] opacity-90 leading-tight ${!isPortrait && 'mt-auto'}`}>{school.address}</p>}
          </div>

          {/* Content */}
          <div className={contentClass}>
            {config.showPhoto && (
              <div className={`shrink-0 ${photoClass} rounded-lg overflow-hidden border-2 border-white shadow-sm mb-2 ${!isPortrait && 'mb-0'}`} style={{ borderColor: config.headerBgColor }}>
                <AssetImage 
                  src={student.photo || `https://ui-avatars.com/api/?name=${encodeURIComponent(student.name)}&background=f1f5f9&color=64748b`} 
                  alt={student.name}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div className={`flex flex-col ${isPortrait ? 'items-center text-center' : 'items-start text-left'} w-full justify-center`}>
              <AutoFitText text={student.name.toUpperCase()} className={`font-${config.fontWeight} mb-1`} style={{ color: config.primaryColor }} minFontSize={8} maxFontSize={parseInt(studentNameSizes[config.studentNameSize].match(/\d+/)?.[0] || '14')} />
              
              <div className={`w-full ${detailSizes[config.detailsSize]} space-y-0.5`}>
                {config.showAdmNo && (
                  <div className={`flex ${isPortrait ? 'justify-between' : 'gap-2'}`}>
                    <span className="text-gray-500 font-medium">ID No:</span>
                    <span className="font-semibold">{student.admission_number}</span>
                  </div>
                )}
                
                <div className={`flex ${isPortrait ? 'justify-between' : 'gap-2'}`}>
                  <span className="text-gray-500 font-medium">Class:</span>
                  <span className="font-semibold">{student.class_name} {student.section_name}</span>
                </div>
                
                {student.date_of_birth && (
                  <div className={`flex ${isPortrait ? 'justify-between' : 'gap-2'}`}>
                    <span className="text-gray-500 font-medium">DOB:</span>
                    <span className="font-semibold">{format(new Date(student.date_of_birth), 'dd/MM/yyyy')}</span>
                  </div>
                )}
                
                {config.showBloodGroup && student.blood_group && (
                  <div className={`flex ${isPortrait ? 'justify-between' : 'gap-2'}`}>
                    <span className="text-gray-500 font-medium">Blood:</span>
                    <span className="font-semibold text-red-600">{student.blood_group}</span>
                  </div>
                )}
                
                {config.showParentNumber && student.parent_mobile && (
                  <div className={`flex ${isPortrait ? 'justify-between' : 'gap-2'}`}>
                    <span className="text-gray-500 font-medium">Parent No:</span>
                    <span className="font-semibold">{student.parent_mobile}</span>
                  </div>
                )}
              </div>
            </div>
            
            {!isPortrait && config.showQRCode && qrCodeUrl && (
              <div className="shrink-0 ml-auto">
                <img src={qrCodeUrl} alt="QR Code" className="w-16 h-16" />
              </div>
            )}
          </div>

          {/* Footer (Portrait only) */}
          {isPortrait && (
            <div className="w-full flex justify-between items-end px-3 pb-2 pt-1 mt-auto">
              {config.showQRCode && qrCodeUrl ? (
                <img src={qrCodeUrl} alt="QR Code" className="w-10 h-10 shrink-0" />
              ) : <div />}
              
              {config.showSignature && (
                <div className="flex flex-col items-center">
                  {school.signature ? (
                    <AssetImage src={school.signature} alt="Signature" className="h-6 w-auto object-contain mb-0.5" />
                  ) : (
                    <div className="h-6 w-16 border-b border-gray-300 mb-0.5" />
                  )}
                  <span className="text-[6px] text-gray-500 uppercase tracking-wide">Principal</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Back side
  return (
    <div 
      className={`${containerClass} flex flex-col bg-white relative overflow-hidden box-border`}
      style={cardStyle}
    >
      <div className="absolute inset-0 z-0 bg-white" style={{ opacity: 1 - bgOpacity }}></div>
      <WatermarkLayer config={config} school={school} className="w-full h-full" />
      
      <div className="relative z-10 w-full h-full flex flex-col p-4">
        <h4 className="text-[10px] font-bold uppercase tracking-wider border-b pb-1 mb-2" style={{ color: config.primaryColor, borderColor: config.accentColor }}>
          Terms & Conditions
        </h4>
        
        <ul className="text-[7px] space-y-1 text-gray-600 list-disc pl-3 mb-auto">
          <li>This card is the property of {school.name || 'the school'}.</li>
          <li>It must be carried by the student at all times.</li>
          <li>If found, please return to the school address.</li>
        </ul>
        
        <div className="text-[7px] text-center border-t pt-2 mt-2" style={{ borderColor: config.accentColor }}>
          <p className="font-bold mb-0.5" style={{ color: config.primaryColor }}>{school.name}</p>
          {config.showAddress && school.address && <p>{school.address}</p>}
          <p>
            {school.phone && <span>Ph: {school.phone}</span>}
            {school.phone && school.email && <span> | </span>}
            {school.email && <span>{school.email}</span>}
          </p>
        </div>
      </div>
    </div>
  );
}
