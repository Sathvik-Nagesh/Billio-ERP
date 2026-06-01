import React from 'react';
import { IDCardConfig, WatermarkPosition } from './types';
import { AssetImage } from '@/components/ui';
import { SchoolSettings } from '@/types';

interface WatermarkLayerProps {
  config: IDCardConfig;
  school: SchoolSettings;
  className?: string;
}

function getPositionStyle(pos: WatermarkPosition): React.CSSProperties {
  const base: React.CSSProperties = { position: 'absolute', zIndex: 5, pointerEvents: 'none' };
  switch (pos) {
    case 'center':
      return { ...base, top: '50%', left: '50%', transform: 'translate(-50%, -50%)' };
    case 'top-left':
      return { ...base, top: '10%', left: '10%' };
    case 'top-right':
      return { ...base, top: '10%', right: '10%' };
    case 'bottom-left':
      return { ...base, bottom: '10%', left: '10%' };
    case 'bottom-right':
      return { ...base, bottom: '10%', right: '10%' };
    default:
      return { ...base, top: '50%', left: '50%', transform: 'translate(-50%, -50%)' };
  }
}

export function WatermarkLayer({ config, school, className = '' }: WatermarkLayerProps) {
  if (!config.watermarkEnabled || config.watermarkType === 'none') return null;

  const opacity = config.watermarkOpacity / 100;
  const rotation = config.watermarkRotation;
  const scale = config.watermarkScale / 100;
  const posStyle = getPositionStyle(config.watermarkPosition);

  const transformStyle = [
    posStyle.transform || '',
    `rotate(${rotation}deg)`,
    `scale(${scale})`,
  ].filter(Boolean).join(' ');

  const containerStyle: React.CSSProperties = {
    ...posStyle,
    transform: transformStyle,
    opacity,
    userSelect: 'none',
    pointerEvents: 'none',
    zIndex: config.watermarkLayer === 'above' ? 15 : 2,
  };

  if (config.watermarkType === 'text' && config.watermarkText) {
    return (
      <div style={containerStyle} className={className}>
        <span
          style={{
            fontSize: `${config.watermarkFontSize}px`,
            color: config.watermarkColor,
            fontWeight: 900,
            letterSpacing: '0.05em',
            whiteSpace: 'nowrap',
            fontFamily: config.fontFamily,
            textTransform: 'uppercase',
          }}
        >
          {config.watermarkText}
        </span>
      </div>
    );
  }

  if (config.watermarkType === 'image') {
    const src = config.watermarkImageSource === 'logo' ? school?.logo
      : config.watermarkImageSource === 'seal' ? school?.seal
      : null;

    if (!src) return null;

    return (
      <div style={containerStyle} className={className}>
        <AssetImage
          src={src}
          alt="Watermark"
          className="w-24 h-24 object-contain"
        />
      </div>
    );
  }

  return null;
}
