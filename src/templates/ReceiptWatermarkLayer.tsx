import React from 'react';
import { SchoolSettings, FeeInvoice } from '@/types';
import { AssetImage } from '@/components/ui';

export interface ReceiptWatermarkConfig {
  enabled: boolean;
  type: 'text' | 'image' | 'none';
  text: string;
  opacity: number;        // 0-100
  rotation: number;       // degrees
  position: 'center' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  fontSize: number;       // px
  color: string;          // hex
  scale: number;          // 50-200
  imageSource: 'logo' | 'seal' | 'none';
  layer: 'behind' | 'above';
  // Dynamic watermarks
  autoPaid: boolean;       // auto show PAID when status=paid
  autoDuplicate: boolean;  // auto show DUPLICATE when reprinted
  autoPreview: boolean;    // auto show PREVIEW in preview mode
}

export const DEFAULT_RECEIPT_WATERMARK: ReceiptWatermarkConfig = {
  enabled: false,
  type: 'none',
  text: '',
  opacity: 15,
  rotation: -30,
  position: 'center',
  fontSize: 72,
  color: '#000000',
  scale: 100,
  imageSource: 'none',
  layer: 'behind',
  autoPaid: true,
  autoDuplicate: false,
  autoPreview: false,
};

interface ReceiptWatermarkLayerProps {
  school: SchoolSettings;
  invoice?: FeeInvoice;
  isPreview?: boolean;
  isDuplicate?: boolean;
  forceText?: string;  // Override watermark text directly
}

function getPositionStyle(pos: string): React.CSSProperties {
  const base: React.CSSProperties = { position: 'absolute', pointerEvents: 'none' };
  switch (pos) {
    case 'center': return { ...base, top: '50%', left: '50%', transform: 'translate(-50%, -50%)' };
    case 'top-left': return { ...base, top: '15%', left: '15%' };
    case 'top-right': return { ...base, top: '15%', right: '15%' };
    case 'bottom-left': return { ...base, bottom: '15%', left: '15%' };
    case 'bottom-right': return { ...base, bottom: '15%', right: '15%' };
    default: return { ...base, top: '50%', left: '50%', transform: 'translate(-50%, -50%)' };
  }
}

export function ReceiptWatermarkLayer({ school, invoice, isPreview, isDuplicate, forceText }: ReceiptWatermarkLayerProps) {
  let config: ReceiptWatermarkConfig = DEFAULT_RECEIPT_WATERMARK;
  try {
    if (school?.receipt_watermark_settings) {
      config = { ...DEFAULT_RECEIPT_WATERMARK, ...JSON.parse(school.receipt_watermark_settings) };
    }
  } catch { /* use defaults */ }

  // Determine effective watermark text (dynamic overrides)
  let effectiveText = config.text;
  let effectiveType = config.type;

  if (forceText) {
    effectiveText = forceText;
    effectiveType = 'text';
  } else if (isPreview && config.autoPreview) {
    effectiveText = 'PREVIEW';
    effectiveType = 'text';
  } else if (isDuplicate && config.autoDuplicate) {
    effectiveText = 'DUPLICATE';
    effectiveType = 'text';
  } else if (invoice?.status === 'paid' && config.autoPaid) {
    effectiveText = 'PAID';
    effectiveType = 'text';
  }

  // Check if anything to show
  const shouldShow = config.enabled || forceText || (isPreview && config.autoPreview) || (isDuplicate && config.autoDuplicate) || (invoice?.status === 'paid' && config.autoPaid);
  if (!shouldShow) return null;
  if (effectiveType === 'none') return null;

  const opacity = config.opacity / 100;
  const posStyle = getPositionStyle(config.position);
  const transform = [
    posStyle.transform || '',
    `rotate(${config.rotation}deg)`,
    `scale(${(config.scale || 100) / 100})`,
  ].filter(Boolean).join(' ');

  const zIndex = config.layer === 'above' ? 20 : 2;

  const containerStyle: React.CSSProperties = {
    ...posStyle,
    transform,
    opacity,
    userSelect: 'none',
    pointerEvents: 'none',
    zIndex,
  };

  if (effectiveType === 'text' && effectiveText) {
    return (
      <div style={containerStyle}>
        <span style={{
          fontSize: `${config.fontSize}px`,
          color: config.color,
          fontWeight: 900,
          letterSpacing: '0.1em',
          whiteSpace: 'nowrap',
          textTransform: 'uppercase',
          display: 'block',
        }}>
          {effectiveText}
        </span>
      </div>
    );
  }

  if (effectiveType === 'image' && config.imageSource !== 'none') {
    const src = config.imageSource === 'logo' ? school?.logo : school?.seal;
    if (!src) return null;
    return (
      <div style={containerStyle}>
        <AssetImage src={src} alt="Watermark" className="w-48 h-48 object-contain" />
      </div>
    );
  }

  return null;
}
