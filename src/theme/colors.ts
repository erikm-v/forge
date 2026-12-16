export const colors = {
  bg: '#12171C',
  bgDeep: '#0C1014',
  surface: '#1B2229',
  surfaceHi: '#232C35',
  border: '#2E3944',
  borderHi: '#3C4A57',
  text: '#F2EEE8',
  textDim: '#9AA6B2',
  textMute: '#6B7885',

  orange: '#FF7A1A',
  orangeShadow: '#C2510A',
  green: '#7BC62D',
  greenShadow: '#55901A',
  greenBg: '#1E2E14',
  red: '#F0524F',
  redShadow: '#B0302E',
  redBg: '#341818',
  blue: '#3A9EE8',
  blueShadow: '#22709F',
  gold: '#FFC93C',
  goldShadow: '#C99412',
  steel: '#8A99A8',
  steelShadow: '#5D6B78',
  locked: '#2A333C',
  lockedShadow: '#1C232A',
} as const;

export type Craft = {
  main: string;
  shadow: string;
  soft: string;
};

export const craftColors: Record<string, Craft> = {
  'manual-driving': { main: '#FF7A1A', shadow: '#C2510A', soft: '#3A2214' },
  'car-care': { main: '#3A9EE8', shadow: '#22709F', soft: '#142A3A' },
  'tools-diy': { main: '#FFC93C', shadow: '#C99412', soft: '#3A3014' },
  grill: { main: '#F0524F', shadow: '#B0302E', soft: '#3A1818' },
  'knots-camping': { main: '#7BC62D', shadow: '#55901A', soft: '#1E2E14' },
  'first-aid': { main: '#FF6B9A', shadow: '#C23E6A', soft: '#3A1826' },
  'home-fixes': { main: '#A98BF5', shadow: '#7457C9', soft: '#261E3A' },
  kitchen: { main: '#3FD0B8', shadow: '#1E9682', soft: '#123330' },
  navigation: { main: '#6E8BFF', shadow: '#4560CC', soft: '#182040' },
};

export function craftOf(moduleId: string): Craft {
  return craftColors[moduleId] ?? { main: colors.orange, shadow: colors.orangeShadow, soft: colors.surface };
}
