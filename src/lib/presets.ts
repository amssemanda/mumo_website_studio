import type { BusinessCategory, BusinessType, StylePreset } from '../types';

export const STYLE_PRESETS: StylePreset[] = [
  // Food & Hospitality (Restaurants / Cafés)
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

  // Beauty & Wellness (Salons / Barbershops)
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

  // Hotels & Lodges
  {
    id: 'safari-lodge',
    name: 'Safari Lodge',
    subtitle: 'Savannah olive & warm brass',
    recommendedFor: ['hotel'],
    primaryColor: '#283618',
    accentColor: '#bc6c25',
    backgroundColor: '#fefae0',
    textColor: '#1f2416',
    fontFamily: 'Playfair Display',
  },
  {
    id: 'lakefront-suite',
    name: 'Lakefront Suite',
    subtitle: 'Midnight navy & warm sand',
    recommendedFor: ['hotel'],
    primaryColor: '#0f2942',
    accentColor: '#d4a373',
    backgroundColor: '#f8fafc',
    textColor: '#0f172a',
    fontFamily: 'Lora',
  },

  // Hospitals & Clinics
  {
    id: 'medicare-teal',
    name: 'MediCare Teal',
    subtitle: 'Clinical teal & pure ice',
    recommendedFor: ['hospital'],
    primaryColor: '#0f766e',
    accentColor: '#0284c7',
    backgroundColor: '#f4fbfa',
    textColor: '#0f172a',
    fontFamily: 'DM Sans',
  },
  {
    id: 'lifeline-clinic',
    name: 'Lifeline Clinic',
    subtitle: 'Trust blue & calm mint',
    recommendedFor: ['hospital'],
    primaryColor: '#1d4ed8',
    accentColor: '#0d9488',
    backgroundColor: '#f8fafc',
    textColor: '#1e293b',
    fontFamily: 'Manrope',
  },

  // Retail & Shops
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
  {
    id: 'urban-boutique',
    name: 'Urban Boutique',
    subtitle: 'Charcoal slate & coral pop',
    recommendedFor: ['retail'],
    primaryColor: '#1e293b',
    accentColor: '#e11d48',
    backgroundColor: '#ffffff',
    textColor: '#0f172a',
    fontFamily: 'DM Sans',
  },
];

export function getPresetCategory(businessType: BusinessType): BusinessCategory {
  if (businessType === 'restaurant' || businessType === 'cafe') return 'food';
  if (businessType === 'salon' || businessType === 'barbershop') return 'beauty';
  if (businessType === 'hotel') return 'hotel';
  if (businessType === 'hospital') return 'hospital';
  return 'retail';
}

export function getPresetsForBusinessType(businessType: BusinessType): StylePreset[] {
  const category = getPresetCategory(businessType);
  const matching = STYLE_PRESETS.filter((preset) => preset.recommendedFor?.includes(category));
  return matching.length > 0 ? matching : STYLE_PRESETS;
}

export function getDefaultPreset(businessType: BusinessType): StylePreset {
  const category = getPresetCategory(businessType);
  return (
    STYLE_PRESETS.find((preset) => preset.recommendedFor?.includes(category)) ?? STYLE_PRESETS[0]
  );
}