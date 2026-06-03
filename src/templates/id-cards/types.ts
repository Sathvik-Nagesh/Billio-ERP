import { Student, SchoolSettings } from '@/types';

// Font families available for ID cards
export type IDCardFont = 'Inter' | 'Poppins' | 'Montserrat' | 'Roboto' | 'Open Sans' | 'Lato';
export type IDCardFontSize = 'xs' | 'sm' | 'base' | 'lg' | 'xl';
export type IDCardContrast = 'low' | 'medium' | 'high';
export type WatermarkPosition = 'center' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
export type WatermarkLayer = 'behind' | 'above';
export type WatermarkType = 'text' | 'image' | 'none';
export type WatermarkImageSource = 'logo' | 'seal' | 'none';

export interface IDCardPreset {
  id: string;
  name: string;
  config: Partial<IDCardConfig>;
}

export interface IDCardConfig {
  // Template & Orientation
  templateId: 'classic' | 'modern' | 'cbse' | 'premium' | 'minimal';
  orientation: 'portrait' | 'landscape';

  // Visibility Toggles
  showLogo: boolean;
  showPhoto: boolean;
  showAdmNo: boolean;
  showAcademicYear: boolean;
  showBloodGroup: boolean;
  showParentNumber: boolean;
  showQRCode: boolean;
  showAddress: boolean;
  showSeal: boolean;
  showSignature: boolean;

  // Color Theme
  primaryColor: string;       // hex e.g. '#2563eb'
  secondaryColor: string;     // hex
  headerBgColor: string;      // hex
  headerTextColor: string;    // hex
  cardBgColor: string;        // hex
  textColor: string;          // hex
  accentColor: string;        // hex (for badges, highlights)

  // Typography
  fontFamily: IDCardFont;
  schoolNameSize: IDCardFontSize;
  studentNameSize: IDCardFontSize;
  detailsSize: IDCardFontSize;
  fontWeight: 'normal' | 'medium' | 'semibold' | 'bold';

  // Asset Sizes (as Tailwind size classes or px)
  logoSize: 'sm' | 'md' | 'lg' | 'xl';      // h-6, h-8, h-10, h-12
  photoSize: 'sm' | 'md' | 'lg' | 'xl';     // w-16, w-20, w-24, w-28
  sealSize: 'sm' | 'md' | 'lg' | 'xl';             // w-8, w-10, w-12
  qrSize: 'sm' | 'md' | 'lg' | 'xl';              // w-10, w-14, w-16
  signatureSize: 'sm' | 'md' | 'lg' | 'xl';        // w-12, w-16, w-20

  // Contrast & Readability
  contrast: IDCardContrast;
  showTextShadow: boolean;
  showCardBorder: boolean;
  cardBorderColor: string;    // hex
  cardBgOpacity: number;      // 0-100
  showShadow: boolean;
  showBorder: boolean;
  bgOpacity: number;

  // Watermark
  watermarkEnabled: boolean;
  watermarkType: WatermarkType;
  watermarkText: string;
  watermarkOpacity: number;       // 0-100
  watermarkRotation: number;      // -90 to 90
  watermarkPosition: WatermarkPosition;
  watermarkScale: number;         // 50-200
  watermarkImageSource: WatermarkImageSource;
  watermarkFontSize: number;      // px e.g. 48
  watermarkColor: string;         // hex
  watermarkLayer: WatermarkLayer;

  // Presets
  savedPresets?: IDCardPreset[];
}

export const DEFAULT_ID_CARD_CONFIG: IDCardConfig = {
  templateId: 'modern',
  orientation: 'portrait',

  showLogo: true,
  showPhoto: true,
  showAdmNo: true,
  showAcademicYear: true,
  showBloodGroup: true,
  showParentNumber: true,
  showQRCode: true,
  showAddress: true,
  showSeal: true,
  showSignature: true,

  primaryColor: '#2563eb',
  secondaryColor: '#1e40af',
  headerBgColor: '#2563eb',
  headerTextColor: '#ffffff',
  cardBgColor: '#ffffff',
  textColor: '#111827',
  accentColor: '#3b82f6',

  fontFamily: 'Inter',
  schoolNameSize: 'sm',
  studentNameSize: 'sm',
  detailsSize: 'xs',
  fontWeight: 'bold',

  logoSize: 'md',
  photoSize: 'md',
  signatureSize: 'md',
  sealSize: 'md',
  qrSize: 'md',

  contrast: 'medium',
  showTextShadow: false,
  showCardBorder: true,
  cardBorderColor: '#e5e7eb',
  cardBgOpacity: 100,
  showShadow: true,
  showBorder: true,
  bgOpacity: 1,

  watermarkEnabled: false,
  watermarkType: 'none',
  watermarkText: '',
  watermarkOpacity: 15,
  watermarkRotation: -30,
  watermarkPosition: 'center',
  watermarkScale: 100,
  watermarkImageSource: 'none',
  watermarkFontSize: 48,
  watermarkColor: '#000000',
  watermarkLayer: 'behind',

  savedPresets: [],
};

export interface IDCardTemplateProps {
  student: Student;
  school: SchoolSettings;
  config: IDCardConfig;
  qrCodeUrl?: string;
  side: 'front' | 'back';
}
