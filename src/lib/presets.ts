import type { BusinessType, StylePreset } from '../types';

export const STYLE_PRESETS: StylePreset[] = [
  {
    id: 'kampala-bistro',
    name: 'Kampala Bistro',
    subtitle: 'Deep forest & warm gold',
    recommendedFor: ['food'],
    primaryColor: '#193828',
    accentColor: '#d49a45',
    backgroundColor: '#fbf8f2',
    textColor: '#1c2620',
    fontFamily: 'Playfair Display',
  },
  {
    id: 'java-roast',
    name: 'Espresso House',
    subtitle: 'Rich roast & copper',
    recommendedFor: ['food'],
    primaryColor: '#2d1c16',
    accentColor: '#c96e32',
    backgroundColor: '#faf6f0',
    textColor: '#241a16',
    fontFamily: 'Lora',
  },
  {
    id: 'flame-grill',
    name: 'Bold Flame',
    subtitle: 'Vibrant crimson & gold',
    recommendedFor: ['food'],
    primaryColor: '#b81d24',
    accentColor: '#f2b705',
    backgroundColor: '#ffffff',
    textColor: '#1d1d1f',
    fontFamily: 'DM Sans',
  },
  {
    id: 'studio-glow',
    name: 'Serene Studio',
    subtitle: 'Plum rose & champagne',
    recommendedFor: ['beauty'],
    primaryColor: '#5a3d46',
    accentColor: '#d4967d',
    backgroundColor: '#fcf8f6',
    textColor: '#2b2124',
    fontFamily: 'Playfair Display',
  },
  {
    id: 'noir-barber',
    name: 'Classic Grooming',
    subtitle: 'Charcoal & brass',
    recommendedFor: ['beauty'],
    primaryColor: '#1f2428',
    accentColor: '#c89b54',
    backgroundColor: '#f7f6f2',
    textColor: '#1a1e22',
    fontFamily: 'Manrope',
  },
  {
    id: 'urban-market',
    name: 'Urban Market',
    subtitle: 'Crisp cobalt & citrus',
    recommendedFor: ['retail'],
    primaryColor: '#1d4e89',
    accentColor: '#ed7d31',
    backgroundColor: '#f8fafc',
    textColor: '#182432',
    fontFamily: 'Manrope',
  },
];

export function getPresetCategory(businessType: BusinessType): 'food' | 'beauty' | 'retail' {
  if (businessType === 'restaurant' || businessType === 'cafe') return 'food';
  if (businessType === 'salon' || businessType === 'barbershop') return 'beauty';
  return 'retail';
}

export function getDefaultPreset(businessType: BusinessType): StylePreset {
  const category = getPresetCategory(businessType);
  return (
    STYLE_PRESETS.find((preset) => preset.recommendedFor.includes(category)) ?? STYLE_PRESETS[0]
  );
}