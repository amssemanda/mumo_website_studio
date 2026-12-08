import type {
  BusinessCategory,
  BusinessType,
  FontChoice,
  SocialPlatform,
  StylePreset,
} from '../types';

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
  hotel: 'Hotel & Lodge',
  salon: 'Salon',
  barbershop: 'Barbershop',
  hospital: 'Hospital & Clinic',
  retail: 'Retail shop',
  pharmacy: 'Pharmacy',
  supermarket: 'Supermarket',
  hardware: 'Hardware',
  wholesale: 'Wholesale',
};

export interface WebsiteTemplateOption {
  id: BusinessCategory;
  businessType: BusinessType;
  demoKey: 'restaurant' | 'salon' | 'hotel' | 'hospital' | 'retail';
  title: string;
  badge: string;
  description: string;
  defaultTagline: string;
  defaultAbout: string;
  defaultHeroUrl: string;
}

export const WEBSITE_TEMPLATES: WebsiteTemplateOption[] = [
  {
    id: 'food',
    businessType: 'restaurant',
    demoKey: 'restaurant',
    title: 'Restaurant & Café',
    badge: 'Culinary Editorial',
    description: 'Full-bleed dark food hero, Food & Drinks tabs, dish grid and warm story band.',
    defaultTagline: 'Fire-grilled flavours, slow mornings and Kampala hospitality.',
    defaultAbout:
      'Every plate starts with local East African harvests, bold house marinades and freshly roasted coffee.',
    defaultHeroUrl:
      'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1400&q=80',
  },
  {
    id: 'beauty',
    businessType: 'salon',
    demoKey: 'salon',
    title: 'Salon & Beauty',
    badge: 'Soft Editorial Split',
    description: 'Arched portrait hero, horizontal treatment cards, durations and WhatsApp booking.',
    defaultTagline: 'Thoughtful hair, skin and nail care crafted around your glow.',
    defaultAbout:
      'Our stylists and aestheticians combine gentle botanical treatments with modern techniques so you leave feeling rested and radiant.',
    defaultHeroUrl:
      'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=1400&q=80',
  },
  {
    id: 'hotel',
    businessType: 'hotel',
    demoKey: 'hotel',
    title: 'Hotel & Lodge',
    badge: 'Hospitality Suites',
    description: 'Resort hero, check-in concierge strip, 2-column room suites with amenities & nightly rates.',
    defaultTagline: 'Restful lakefront suites, warm Ugandan hospitality and peaceful retreats.',
    defaultAbout:
      'Set along tranquil gardens with effortless airport access, our rooms combine handcrafted East African comfort with attentive concierge service.',
    defaultHeroUrl:
      'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1400&q=80',
  },
  {
    id: 'hospital',
    businessType: 'hospital',
    demoKey: 'hospital',
    title: 'Hospital & Clinic',
    badge: 'Clinical Trust',
    description: 'Bright clinical trust header, 24/7 reception CTA, medical department directory & visit times.',
    defaultTagline: 'Compassionate, modern healthcare and specialist clinics available 24/7.',
    defaultAbout:
      'Our multidisciplinary medical team delivers timely diagnostics, outpatient specialist clinics and round-the-clock emergency care in a calm environment.',
    defaultHeroUrl:
      'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1400&q=80',
  },
  {
    id: 'retail',
    businessType: 'retail',
    demoKey: 'retail',
    title: 'Retail Store',
    badge: 'Modern Storefront',
    description: 'Compact shop banner, category filters, crisp product cards, stock pills & WhatsApp ordering.',
    defaultTagline: 'Curated East African essentials stocked fresh every day.',
    defaultAbout:
      'We partner directly with Ugandan growers and makers to bring dependable quality, transparent pricing and warm service to your doorstep.',
    defaultHeroUrl:
      'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1400&q=80',
  },
];

export const STYLE_PRESETS: StylePreset[] = [
  {
    id: 'kampala-bistro',
    name: 'Kampala Bistro',
    subtitle: 'Deep forest & warm gold',
    recommendedFor: ['food'],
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
    recommendedFor: ['food'],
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
    recommendedFor: ['food'],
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
    recommendedFor: ['beauty'],
    primaryColor: '#5b3446',
    accentColor: '#d49a89',
    backgroundColor: '#fcf8f6',
    textColor: '#2d1e25',
    fontFamily: 'Playfair Display',
  },
  {
    id: 'classic-grooming',
    name: 'Classic Grooming',
    subtitle: 'Obsidian & champagne gold',
    recommendedFor: ['beauty'],
    primaryColor: '#1c1917',
    accentColor: '#c59b5f',
    backgroundColor: '#fafaf9',
    textColor: '#1c1917',
    fontFamily: 'Lora',
  },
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
  {
    id: 'modern-market',
    name: 'Modern Market',
    subtitle: 'Crisp navy & bright orange',
    recommendedFor: ['retail'],
    primaryColor: '#1d4e89',
    accentColor: '#ed7d31',
    backgroundColor: '#f8fafc',
    textColor: '#1e293b',
    fontFamily: 'DM Sans',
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
    fontFamily: 'Manrope',
  },
];

export function isFoodBusiness(type: BusinessType): boolean {
  return type === 'restaurant' || type === 'cafe';
}

export function isBeautyBusiness(type: BusinessType): boolean {
  return type === 'salon' || type === 'barbershop';
}

export function isHotelBusiness(type: BusinessType): boolean {
  return type === 'hotel';
}

export function isHospitalBusiness(type: BusinessType): boolean {
  return type === 'hospital';
}

export function isRetailBusiness(type: BusinessType): boolean {
  return !isFoodBusiness(type) && !isBeautyBusiness(type) && !isHotelBusiness(type) && !isHospitalBusiness(type);
}

export function getBusinessCategory(type: BusinessType): BusinessCategory {
  if (isFoodBusiness(type)) return 'food';
  if (isBeautyBusiness(type)) return 'beauty';
  if (isHotelBusiness(type)) return 'hotel';
  if (isHospitalBusiness(type)) return 'hospital';
  return 'retail';
}

export function getPresetsForBusinessType(type: BusinessType): StylePreset[] {
  const category = getBusinessCategory(type);
  const matching = STYLE_PRESETS.filter((p) => p.recommendedFor?.includes(category));
  return matching.length > 0 ? matching : STYLE_PRESETS;
}

export function getDefaultPresetForBusinessType(type: BusinessType): StylePreset {
  return getPresetsForBusinessType(type)[0] ?? STYLE_PRESETS[0];
}

export function getCatalogueNoun(type: BusinessType): string {
  if (isFoodBusiness(type)) return 'Menu';
  if (isBeautyBusiness(type)) return 'Services';
  if (isHotelBusiness(type)) return 'Rooms & Suites';
  if (isHospitalBusiness(type)) return 'Departments & Services';
  return 'Products';
}

export function getAddItemLabel(type: BusinessType): string {
  if (isFoodBusiness(type)) return 'Add menu item';
  if (isBeautyBusiness(type)) return 'Add service';
  if (isHotelBusiness(type)) return 'Add room / suite';
  if (isHospitalBusiness(type)) return 'Add medical service';
  return 'Add product';
}

export function getTemplateSubtitle(type: BusinessType): string {
  if (isFoodBusiness(type)) {
    return 'Bold food photography, Food & Drinks tabs, and instant call or WhatsApp ordering.';
  }
  if (isBeautyBusiness(type)) {
    return 'Editorial service showcase with treatment durations, gallery photos, and WhatsApp booking.';
  }
  if (isHotelBusiness(type)) {
    return 'Hospitality showcase with multi-photo room suites, amenities, nightly rates, and reservation CTA.';
  }
  if (isHospitalBusiness(type)) {
    return 'Clean clinical layout with medical departments, consultation hours, and direct patient enquiry.';
  }
  return 'Modern retail storefront with multi-image product cards, stock status, and branch contact.';
}