import type { BusinessType, FontChoice, SocialPlatform, StylePreset } from '../types';

export const FONT_OPTIONS: FontChoice[] = [
  'DM Sans',
  'Lora',
  'Playfair Display',
  'Manrope',
];

export const SOCIAL_PLATFORMS: Array<{ key: SocialPlatform; label: string; placeholder: string }> = [
  { key: 'instagram', label: 'Instagram', placeholder: 'https://instagram.com/yourbusiness' },
  { key: 'tiktok', label: 'TikTok', placeholder: 'https://tiktok.com/@yourbusiness' },
  { key: 'facebook', label: 'Facebook', placeholder: 'https://facebook.com/yourbusiness' },
  { key: 'snapchat', label: 'Snapchat', placeholder: 'https://snapchat.com/add/yourbusiness' },
  { key: 'x', label: 'X', placeholder: 'https://x.com/yourbusiness' },
];

export const BUSINESS_TYPE_LABELS: Record<BusinessType, string> = {
  restaurant: 'Restaurant',
  cafe: 'Café',
  salon: 'Salon',
  barbershop: 'Barbershop',
  retail: 'Retail shop',
  pharmacy: 'Pharmacy',
  supermarket: 'Supermarket',
  hardware: 'Hardware',
  wholesale: 'Wholesale',
};

export const STYLE_PRESETS: StylePreset[] = [
  {
    id: 'kampala-bistro',
    name: 'Kampala Bistro',
    subtitle: 'Deep forest & warm gold',
    primaryColor: '#1b4332',
    accentColor: '#d99b38',
    backgroundColor: '#fbf9f4',
    textColor: '#1b2820',
    fontFamily: 'Playfair Display',
  },
  {
    id: 'roast-crema',
    name: 'Java Roast',
    subtitle: 'Espresso & caramel amber',
    primaryColor: '#3e2314',
    accentColor: '#d97724',
    backgroundColor: '#fdf8f3',
    textColor: '#251710',
    fontFamily: 'Lora',
  },
  {
    id: 'flame-crunch',
    name: 'Flame & Crunch',
    subtitle: 'Bold crimson & charcoal',
    primaryColor: '#b91c1c',
    accentColor: '#f59e0b',
    backgroundColor: '#ffffff',
    textColor: '#18181b',
    fontFamily: 'Manrope',
  },
  {
    id: 'serene-studio',
    name: 'Serene Studio',
    subtitle: 'Plum rose & soft cream',
    primaryColor: '#5b3446',
    accentColor: '#d49a89',
    backgroundColor: '#fcf8f6',
    textColor: '#2d1e25',
    fontFamily: 'Playfair Display',
  },
  {
    id: 'modern-market',
    name: 'Modern Market',
    subtitle: 'Crisp navy & bright orange',
    primaryColor: '#1d4e89',
    accentColor: '#ed7d31',
    backgroundColor: '#f8fafc',
    textColor: '#1e293b',
    fontFamily: 'DM Sans',
  },
];

export function isFoodBusiness(type: BusinessType): boolean {
  return type === 'restaurant' || type === 'cafe';
}

export function isBeautyBusiness(type: BusinessType): boolean {
  return type === 'salon' || type === 'barbershop';
}

export function getCatalogueNoun(type: BusinessType): string {
  if (isFoodBusiness(type)) return 'Menu';
  if (isBeautyBusiness(type)) return 'Services';
  return 'Products';
}

export function getTemplateSubtitle(type: BusinessType): string {
  if (isFoodBusiness(type)) return 'Bold photography, food & drink tabs, and clear call/WhatsApp actions.';
  if (isBeautyBusiness(type)) return 'Editorial service showcase with treatment durations and direct WhatsApp booking.';
  return 'Clean product catalogue layout with stock status and branch contact.';
}