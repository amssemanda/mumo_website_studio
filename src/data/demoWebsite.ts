import { getDefaultPreset } from '../lib/presets';
import type { MumoWorkspaceData, WebsiteSettings } from '../types';

export function slugify(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

const DEMO_HERO_IMAGES: Record<string, string> = {
  restaurant:
    'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1400&q=80',
  cafe:
    'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=1400&q=80',
  hotel:
    'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1400&q=80',
  salon:
    'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=1400&q=80',
  barbershop:
    'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=1400&q=80',
  hospital:
    'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1400&q=80',
  retail:
    'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1400&q=80',
};

const DEMO_ITEM_IMAGES: Record<string, string[]> = {
  'item-avocado-toast': [
    'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=800&q=80',
  ],
  'item-peri-platter': [
    'https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?auto=format&fit=crop&w=800&q=80',
  ],
  'item-tilapia-curry': [
    'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=800&q=80',
  ],
  'item-citrus-cake': [
    'https://images.unsplash.com/photo-1562376552-0d160a2f238d?auto=format&fit=crop&w=800&q=80',
  ],
  'item-caramel-macchiato': [
    'https://images.unsplash.com/photo-1572442388796-11668a67e53d?auto=format&fit=crop&w=800&q=80',
  ],
  'item-passion-cooler': [
    'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=800&q=80',
  ],
  'srv-silk-press': [
    'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=800&q=80',
  ],
  'srv-radiance-facial': [
    'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=800&q=80',
  ],
  'srv-gel-mani': [
    'https://images.unsplash.com/photo-1604654894610-df63bc536371?auto=format&fit=crop&w=800&q=80',
  ],
  'room-lake-suite': [
    'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80',
  ],
  'room-garden-deluxe': [
    'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1596394516093-501ba68a0ba6?auto=format&fit=crop&w=800&q=80',
  ],
  'med-gp-consult': [
    'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=800&q=80',
  ],
  'med-pediatrics': [
    'https://images.unsplash.com/photo-1584515933487-779824d29309?auto=format&fit=crop&w=800&q=80',
  ],
  'med-lab-panel': [
    'https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=800&q=80',
  ],
  'prd-elgon-beans': [
    'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?auto=format&fit=crop&w=800&q=80',
  ],
  'prd-raw-honey': [
    'https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=800&q=80',
  ],
};

const DEFAULT_TAGLINES: Record<string, string> = {
  restaurant: 'Fire-grilled flavours, slow mornings and Kampala hospitality.',
  cafe: 'Freshly roasted Ugandan coffee, warm bakes and unhurried mornings.',
  hotel: 'Restful lakefront suites, warm Ugandan hospitality and peaceful retreats.',
  salon: 'Thoughtful hair, skin and nail care crafted around your glow.',
  barbershop: 'Sharp cuts, hot towel shaves and effortless everyday grooming.',
  hospital: 'Compassionate, modern healthcare and specialist clinics available 24/7.',
  retail: 'Curated East African essentials stocked fresh every day.',
};

const DEFAULT_ABOUT: Record<string, string> = {
  restaurant:
    'Every plate starts with local East African harvests, bold house marinades and freshly roasted coffee. Drop by for breakfast, a lively business lunch or dinner under the Kololo palms.',
  cafe:
    'A warm neighbourhood roastery serving single-origin Mount Elgon espresso, house-baked pastries and wholesome all-day plates.',
  hotel:
    'Set along tranquil gardens with effortless airport access, our rooms combine handcrafted East African comfort with attentive concierge service.',
  salon:
    'Our stylists and aestheticians combine gentle botanical treatments with modern techniques so you leave feeling rested, confident and radiant.',
  barbershop:
    'Precision grooming in a calm, welcoming chair—built on clean lines, quality products and consistent craft.',
  hospital:
    'Our multidisciplinary medical team delivers timely diagnostics, outpatient specialist clinics and round-the-clock emergency care in a calm environment.',
  retail:
    'We partner directly with Ugandan growers and makers to bring dependable quality, transparent pricing and warm service to your doorstep.',
};

export function createInitialWebsiteSettings(
  data: MumoWorkspaceData,
  options: { withDemoMedia?: boolean } = {}
): WebsiteSettings {
  const preset = getDefaultPreset(data.organisation.businessType);
  const slug = slugify(`${data.organisation.businessName}-${data.branch.branchName}`) || 'mumo-site';
  const bType = data.organisation.businessType;
  const withDemoMedia = options.withDemoMedia ?? false;

  const itemImages: Record<string, string[]> = {};
  if (withDemoMedia) {
    for (const item of data.items) {
      if (DEMO_ITEM_IMAGES[item.id]) {
        itemImages[item.id] = [...DEMO_ITEM_IMAGES[item.id]];
      }
    }
  }

  return {
    siteSlug: slug,
    presetId: preset.id,
    tagline: withDemoMedia ? DEFAULT_TAGLINES[bType] ?? DEFAULT_TAGLINES.retail : '',
    about: withDemoMedia ? DEFAULT_ABOUT[bType] ?? DEFAULT_ABOUT.retail : '',
    primaryColor: preset.primaryColor,
    accentColor: preset.accentColor,
    backgroundColor: preset.backgroundColor,
    textColor: preset.textColor,
    fontFamily: preset.fontFamily,
    logoUrl: '',
    heroImageUrl: withDemoMedia ? DEMO_HERO_IMAGES[bType] ?? DEMO_HERO_IMAGES.retail : '',
    whatsapp: '',
    directionsUrl: '',
    showPrices: true,
    businessOverrides: {},
    socialOverrides: {
      instagram: '',
      tiktok: '',
      facebook: '',
      x: '',
      snapchat: '',
    },
    hoursOverrides: {},
    itemOverrides: {},
    itemImages,
    customGroups: [],
    customItems: [],
    featuredItemIds: data.items.filter((item) => item.isTopSeller).map((item) => item.id),
    featuredPromotionIds: data.promotions.filter((promo) => promo.isActive).map((promo) => promo.id),
  };
}