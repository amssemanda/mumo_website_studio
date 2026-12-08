export type BusinessType =
  | 'restaurant'
  | 'cafe'
  | 'hotel'
  | 'salon'
  | 'barbershop'
  | 'hospital'
  | 'retail'
  | 'pharmacy'
  | 'supermarket'
  | 'hardware'
  | 'wholesale';

export type BusinessCategory = 'food' | 'beauty' | 'hotel' | 'hospital' | 'retail';

export type FontFamily = 'DM Sans' | 'Lora' | 'Playfair Display' | 'Manrope';
export type FontChoice = FontFamily;
export type SocialPlatform = 'instagram' | 'tiktok' | 'facebook' | 'x' | 'snapchat';

export type SocialLinks = Record<SocialPlatform, string>;

export interface BusinessHour {
  dayOfWeek: number; // 0 = Sunday .. 6 = Saturday
  day: string;
  isOpen: boolean;
  open: string; // HH:MM
  close: string; // HH:MM
}

export interface HoursOverride {
  isOpen?: boolean;
  open?: string;
  close?: string;
}

export interface MenuGroup {
  id: string;
  name: string;
  kind: 'food' | 'drinks' | 'services' | 'products' | 'rooms' | 'departments';
  sortOrder: number;
}

export interface CatalogueItem {
  id: string;
  groupId: string;
  name: string;
  description: string;
  price: number;
  itemType: 'dish' | 'drink' | 'service' | 'product' | 'room' | 'treatment';
  durationMinutes: number | null;
  available: boolean;
  stockStatus: 'in_stock' | 'low_stock' | 'out_of_stock' | null;
  isTopSeller: boolean;
  amenities?: string[];
  unitLabel?: string;
}

export interface ItemOverride {
  name?: string;
  description?: string;
  price?: number;
  available?: boolean;
  durationMinutes?: number | null;
  stockStatus?: 'in_stock' | 'low_stock' | 'out_of_stock' | null;
  amenities?: string[];
  unitLabel?: string;
}

export interface Promotion {
  id: string;
  name: string;
  description: string;
  offerText: string;
  startsAt: string | null;
  endsAt: string | null;
  isActive: boolean;
  sortOrder: number;
}

export interface MumoWorkspaceData {
  organisation: {
    id: string;
    businessName: string;
    businessType: BusinessType;
    socials: Partial<SocialLinks>;
  };
  branch: {
    id: string;
    branchName: string;
    address: string;
    phone: string;
    email: string;
    currency: string;
    timezone: string;
  };
  hours: BusinessHour[];
  groups: MenuGroup[];
  items: CatalogueItem[];
  promotions: Promotion[];
}

export interface BusinessOverrides {
  businessName?: string;
  branchName?: string;
  address?: string;
  phone?: string;
  email?: string;
  businessType?: BusinessType;
}

export interface WebsiteSettings {
  siteSlug: string;
  presetId: string;
  tagline: string;
  about: string;
  primaryColor: string;
  accentColor: string;
  backgroundColor: string;
  textColor: string;
  fontFamily: FontFamily;
  logoUrl: string;
  heroImageUrl: string;
  whatsapp: string;
  directionsUrl: string;
  showPrices: boolean;
  businessOverrides: BusinessOverrides;
  socialOverrides: SocialLinks;
  hoursOverrides: Record<number, HoursOverride>;
  itemOverrides: Record<string, ItemOverride>;
  itemImages: Record<string, string[]>;
  customGroups?: MenuGroup[];
  customItems?: CatalogueItem[];
  featuredItemIds: string[];
  featuredPromotionIds: string[];
}

export interface PublishedWebsitePayload extends MumoWorkspaceData {
  settings: WebsiteSettings;
}

export interface PublicationStatus {
  publishedAt: string | null;
  scheduledAt: string | null;
}

export interface StylePreset {
  id: string;
  name: string;
  subtitle: string;
  recommendedFor?: BusinessCategory[];
  primaryColor: string;
  accentColor: string;
  backgroundColor: string;
  textColor: string;
  fontFamily: FontFamily;
}