/**
 * Compass — Dark brown/black/brass color palette.
 * Derived from the approved Stitch UI design reference.
 */
export const Colors = {
  // Backgrounds
  bg: '#090807',
  bgSecondary: '#100C09',
  bgCompass: '#15100C',
  bgSurface: '#1C1510',
  bgElevated: '#241A13',

  // Borders
  border: '#35271C',
  borderSubtle: '#35271C66', // 40% opacity
  borderMuted: '#35271C4D', // 30% opacity
  borderInner: '#35271C33', // 20% opacity

  // Text
  textPrimary: '#F1E8DC',
  textSecondary: '#A99887',
  textMuted: '#68594D',

  // Brass accents
  brass: '#B88A5A',
  brassActive: '#D0A16D',
  brassSubtle: '#B88A5A1A', // 10% opacity

  // Compass tick marks
  tickMinor: '#4f453b',
  tickMid: '#8B7A6A',
  tickMajor: '#B88A5A',
  labelDegree: '#A99887',

  // Status
  statusActive: '#D0A16D',
  error: '#FF6B6B',
  success: '#7EBF8E',

  // Bezel
  bezelOuter: '#0c0a08',
  bezelInner: '#110e0c',
} as const;
