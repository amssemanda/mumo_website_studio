import { DEMO_PROFILES, type DemoProfileKey } from '../data/demoData';
import { createInitialWebsiteSettings, slugify } from '../data/demoWebsite';
import { SOCIAL_PLATFORMS } from '../data/presets';
import type {
  BusinessHour,
  CatalogueItem,
  ItemOverride,
  MenuGroup,
  MumoWorkspaceData,
  PublicationStatus,
  PublishedWebsitePayload,
  WebsiteSettings,
} from '../types';
import { isSupabaseConfigured, supabase } from './supabase';

const IMAGE_BUCKET = 'website-images';
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const DEMO_DRAFT_STORAGE_KEY = 'mumo_studio_demo_drafts_v1';
const DEMO_PUBLISHED_STORAGE_KEY = 'mumo_studio_demo_published_v1';

const CUSTOM_ITEMS_META_KEY = '__customItems';
const CUSTOM_GROUPS_META_KEY = '__customGroups';

const STANDARD_WEEK_DAYS: Array<{ dayOfWeek: number; day: string }> = [
  { dayOfWeek: 1, day: 'Monday' },
  { dayOfWeek: 2, day: 'Tuesday' },
  { dayOfWeek: 3, day: 'Wednesday' },
  { dayOfWeek: 4, day: 'Thursday' },
  { dayOfWeek: 5, day: 'Friday' },
  { dayOfWeek: 6, day: 'Saturday' },
  { dayOfWeek: 0, day: 'Sunday' },
];

interface DemoPublicationRecord {
  payload: PublishedWebsitePayload;
  publishedAt: string | null;
  scheduledAt: string | null;
  scheduledPayload: PublishedWebsitePayload | null;
}

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in demo mode
  }
}

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return 'Use a PNG, JPG or WebP image.';
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return 'Images must be 2 MB or smaller.';
  }
  return null;
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Could not read image file.'));
    };
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.readAsDataURL(file);
  });
}

function normalizeItemImages(
  raw: Record<string, string | string[]> | undefined | null
): Record<string, string[]> {
  if (!raw) return {};
  const normalized: Record<string, string[]> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (Array.isArray(value)) {
      const cleaned = value.filter((url): url is string => typeof url === 'string' && url.length > 0);
      if (cleaned.length > 0) normalized[key] = cleaned;
    } else if (typeof value === 'string' && value.length > 0) {
      normalized[key] = [value];
    }
  }
  return normalized;
}

function extractCustomMeta(rawOverrides: Record<string, unknown> | null | undefined): {
  itemOverrides: Record<string, ItemOverride>;
  customItems: CatalogueItem[];
  customGroups: MenuGroup[];
} {
  if (!rawOverrides || typeof rawOverrides !== 'object') {
    return { itemOverrides: {}, customItems: [], customGroups: [] };
  }

  const copy: Record<string, ItemOverride> = {};
  let customItems: CatalogueItem[] = [];
  let customGroups: MenuGroup[] = [];

  for (const [key, val] of Object.entries(rawOverrides)) {
    if (key === CUSTOM_ITEMS_META_KEY && Array.isArray(val)) {
      customItems = val as CatalogueItem[];
    } else if (key === CUSTOM_GROUPS_META_KEY && Array.isArray(val)) {
      customGroups = val as MenuGroup[];
    } else if (val && typeof val === 'object') {
      copy[key] = val as ItemOverride;
    }
  }

  return { itemOverrides: copy, customItems, customGroups };
}

function mergeSettingsWithDefaults(
  raw: Partial<WebsiteSettings> | null | undefined,
  mumoData: MumoWorkspaceData
): WebsiteSettings {
  const base = createInitialWebsiteSettings(mumoData, { withDemoMedia: false });
  if (!raw) return base;

  return {
    ...base,
    ...raw,
    siteSlug: slugify(raw.siteSlug || base.siteSlug) || base.siteSlug,
    businessOverrides: {
      ...(raw.businessOverrides ?? {}),
    },
    socialOverrides: {
      ...base.socialOverrides,
      ...(raw.socialOverrides ?? {}),
    },
    hoursOverrides: raw.hoursOverrides ?? {},
    itemOverrides: raw.itemOverrides ?? {},
    itemImages: normalizeItemImages(
      raw.itemImages as Record<string, string | string[]> | undefined
    ),
    customGroups: Array.isArray(raw.customGroups) ? raw.customGroups : [],
    customItems: Array.isArray(raw.customItems) ? raw.customItems : [],
    featuredItemIds: Array.isArray(raw.featuredItemIds)
      ? raw.featuredItemIds
      : base.featuredItemIds,
    featuredPromotionIds: Array.isArray(raw.featuredPromotionIds)
      ? raw.featuredPromotionIds
      : base.featuredPromotionIds,
  };
}

export async function ensureMumoWorkspaceProvisioned(): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.rpc('provision_mumo_demo_workspace');
  if (error) throw new Error(error.message);
}

export async function fetchMumoEditorData(): Promise<MumoWorkspaceData> {
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }

  const { data, error } = await supabase.rpc('get_website_editor_data');
  if (error) throw new Error(error.message);
  if (!data) throw new Error('Could not load Mumo workspace data.');

  return data as MumoWorkspaceData;
}

export async function loadWebsiteDraft(
  userId: string,
  mumoData: MumoWorkspaceData
): Promise<{ settings: WebsiteSettings; exists: boolean }> {
  if (!supabase) {
    return {
      settings: createInitialWebsiteSettings(mumoData, { withDemoMedia: true }),
      exists: false,
    };
  }

  const { data, error } = await supabase
    .from('website_sites')
    .select('*')
    .eq('owner_id', userId)
    .eq('branch_id', mumoData.branch.id)
    .maybeSingle();

  if (error) throw new Error(error.message);

  if (!data) {
    return {
      settings: createInitialWebsiteSettings(mumoData, { withDemoMedia: false }),
      exists: false,
    };
  }

  const extracted = extractCustomMeta(data.item_overrides);

  const mapped: Partial<WebsiteSettings> = {
    siteSlug: data.site_slug,
    presetId: data.preset_id,
    tagline: data.tagline ?? '',
    about: data.about ?? '',
    primaryColor: data.primary_color,
    accentColor: data.accent_color,
    backgroundColor: data.background_color,
    textColor: data.text_color,
    fontFamily: data.font_family,
    logoUrl: data.logo_url ?? '',
    heroImageUrl: data.hero_image_url ?? '',
    whatsapp: data.whatsapp ?? '',
    directionsUrl: data.directions_url ?? '',
    showPrices: Boolean(data.show_prices),
    businessOverrides: data.business_overrides ?? {},
    socialOverrides: data.social_overrides ?? {},
    hoursOverrides: data.hours_overrides ?? {},
    itemOverrides: extracted.itemOverrides,
    itemImages: normalizeItemImages(data.item_images),
    customGroups: Array.isArray(data.custom_groups) ? data.custom_groups : extracted.customGroups,
    customItems: Array.isArray(data.custom_items) ? data.custom_items : extracted.customItems,
    featuredItemIds: data.featured_item_ids ?? [],
    featuredPromotionIds: data.featured_promotion_ids ?? [],
  };

  return {
    settings: mergeSettingsWithDefaults(mapped, mumoData),
    exists: true,
  };
}

export async function loadPublicationStatus(branchId: string): Promise<PublicationStatus> {
  if (!supabase) {
    return { publishedAt: null, scheduledAt: null };
  }

  const { data, error } = await supabase
    .from('website_publications')
    .select('published_at, scheduled_at')
    .eq('branch_id', branchId)
    .maybeSingle();

  if (error) throw new Error(error.message);

  return {
    publishedAt: data?.published_at ?? null,
    scheduledAt: data?.scheduled_at ?? null,
  };
}

async function uploadWebsiteImage(
  userId: string,
  branchId: string,
  slot: string,
  file: File
): Promise<string> {
  if (!supabase) {
    return fileToDataUrl(file);
  }

  const validationError = validateImageFile(file);
  if (validationError) throw new Error(validationError);

  const ext =
    file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const safeSlot = slot.replace(/[^a-z0-9_-]/gi, '-').slice(0, 60);
  const path = `${userId}/${branchId}/${safeSlot}-${Date.now()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(IMAGE_BUCKET)
    .upload(path, file, {
      cacheControl: '3600',
      upsert: true,
      contentType: file.type,
    });

  if (uploadError) throw new Error(uploadError.message);

  const { data } = supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

function applyUploadedItemImage(
  itemImages: Record<string, string[]>,
  slot: string,
  resolvedUrl: string
): void {
  const rest = slot.slice(5); // strip 'item:'
  const sepIndex = rest.indexOf('::');
  const itemId = sepIndex >= 0 ? rest.slice(0, sepIndex) : rest;
  const previewToken = sepIndex >= 0 ? rest.slice(sepIndex + 2) : null;

  const existing = [...(itemImages[itemId] ?? [])];
  if (previewToken) {
    const tokenIndex = existing.indexOf(previewToken);
    if (tokenIndex >= 0) {
      existing[tokenIndex] = resolvedUrl;
    } else {
      existing.push(resolvedUrl);
    }
  } else {
    existing.push(resolvedUrl);
  }
  itemImages[itemId] = existing;
}

export async function saveWebsiteDraft(
  userId: string,
  branchId: string,
  settings: WebsiteSettings,
  pendingFiles: Record<string, File>
): Promise<WebsiteSettings> {
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }

  const cleanSlug = slugify(settings.siteSlug);
  if (cleanSlug.length < 2) {
    throw new Error('Choose a website address with at least 2 letters or numbers.');
  }

  const nextSettings: WebsiteSettings = {
    ...settings,
    siteSlug: cleanSlug,
    itemImages: normalizeItemImages(settings.itemImages),
  };

  for (const [slot, file] of Object.entries(pendingFiles)) {
    const publicUrl = await uploadWebsiteImage(userId, branchId, slot, file);
    if (slot === 'logo') {
      nextSettings.logoUrl = publicUrl;
    } else if (slot === 'hero') {
      nextSettings.heroImageUrl = publicUrl;
    } else if (slot.startsWith('item:')) {
      applyUploadedItemImage(nextSettings.itemImages, slot, publicUrl);
    }
  }

  const packedItemOverrides: Record<string, unknown> = {
    ...nextSettings.itemOverrides,
    [CUSTOM_ITEMS_META_KEY]: nextSettings.customItems ?? [],
    [CUSTOM_GROUPS_META_KEY]: nextSettings.customGroups ?? [],
  };

  const { error } = await supabase.from('website_sites').upsert(
    {
      owner_id: userId,
      branch_id: branchId,
      site_slug: nextSettings.siteSlug,
      preset_id: nextSettings.presetId,
      tagline: nextSettings.tagline,
      about: nextSettings.about,
      primary_color: nextSettings.primaryColor,
      accent_color: nextSettings.accentColor,
      background_color: nextSettings.backgroundColor,
      text_color: nextSettings.textColor,
      font_family: nextSettings.fontFamily,
      logo_url: nextSettings.logoUrl,
      hero_image_url: nextSettings.heroImageUrl,
      whatsapp: nextSettings.whatsapp,
      directions_url: nextSettings.directionsUrl,
      show_prices: nextSettings.showPrices,
      business_overrides: nextSettings.businessOverrides,
      social_overrides: nextSettings.socialOverrides,
      hours_overrides: nextSettings.hoursOverrides,
      item_overrides: packedItemOverrides,
      item_images: nextSettings.itemImages,
      featured_item_ids: nextSettings.featuredItemIds,
      featured_promotion_ids: nextSettings.featuredPromotionIds,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'branch_id' }
  );

  if (error) {
    if (error.message.includes('website_sites_site_slug_key')) {
      throw new Error('That website address is already taken. Try another one.');
    }
    throw new Error(error.message);
  }

  return nextSettings;
}

export async function publishWebsiteSnapshot(
  branchId: string,
  publishAt?: string
): Promise<PublicationStatus> {
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }

  const { data, error } = await supabase.rpc('publish_website', {
    p_branch_id: branchId,
    p_publish_at: publishAt ?? null,
  });

  if (error) throw new Error(error.message);

  return {
    publishedAt: data?.publishedAt ?? null,
    scheduledAt: data?.scheduledAt ?? null,
  };
}

// ---------- Local Demo Mode Persistence (for Management Pitch without Supabase) ----------

export function loadDemoWorkspace(profileKey: DemoProfileKey): {
  mumoData: MumoWorkspaceData;
  settings: WebsiteSettings;
  exists: boolean;
  publication: PublicationStatus;
} {
  const mumoData = DEMO_PROFILES[profileKey] ?? DEMO_PROFILES.restaurant;
  const drafts = readJsonStorage<
    Record<string, { exists: boolean; settings: Partial<WebsiteSettings> }>
  >(DEMO_DRAFT_STORAGE_KEY, {});
  const saved = drafts[profileKey];

  const publishedMap = readJsonStorage<Record<string, DemoPublicationRecord>>(
    DEMO_PUBLISHED_STORAGE_KEY,
    {}
  );
  const pubEntry = Object.values(publishedMap).find(
    (entry) => entry.payload.branch.id === mumoData.branch.id
  );

  if (saved) {
    return {
      mumoData,
      settings: mergeSettingsWithDefaults(saved.settings, mumoData),
      exists: saved.exists,
      publication: {
        publishedAt: pubEntry?.publishedAt ?? null,
        scheduledAt: pubEntry?.scheduledAt ?? null,
      },
    };
  }

  return {
    mumoData,
    settings: createInitialWebsiteSettings(mumoData, { withDemoMedia: true }),
    exists: true,
    publication: {
      publishedAt: pubEntry?.publishedAt ?? null,
      scheduledAt: pubEntry?.scheduledAt ?? null,
    },
  };
}

export async function saveDemoDraft(
  profileKey: DemoProfileKey,
  mumoData: MumoWorkspaceData,
  settings: WebsiteSettings,
  pendingFiles: Record<string, File>,
  exists = true
): Promise<WebsiteSettings> {
  const nextSettings: WebsiteSettings = {
    ...settings,
    siteSlug: slugify(settings.siteSlug) || createInitialWebsiteSettings(mumoData).siteSlug,
    itemImages: normalizeItemImages(settings.itemImages),
  };

  for (const [slot, file] of Object.entries(pendingFiles)) {
    const dataUrl = await fileToDataUrl(file);
    if (slot === 'logo') {
      nextSettings.logoUrl = dataUrl;
    } else if (slot === 'hero') {
      nextSettings.heroImageUrl = dataUrl;
    } else if (slot.startsWith('item:')) {
      applyUploadedItemImage(nextSettings.itemImages, slot, dataUrl);
    }
  }

  const drafts = readJsonStorage<
    Record<string, { exists: boolean; settings: WebsiteSettings }>
  >(DEMO_DRAFT_STORAGE_KEY, {});
  drafts[profileKey] = { exists, settings: nextSettings };
  writeJsonStorage(DEMO_DRAFT_STORAGE_KEY, drafts);

  return nextSettings;
}

export function publishDemoWebsite(
  mumoData: MumoWorkspaceData,
  settings: WebsiteSettings,
  publishAt?: string
): PublicationStatus {
  const slug = slugify(settings.siteSlug) || 'mumo-site';
  const nowIso = new Date().toISOString();
  const isScheduled = Boolean(publishAt && Date.parse(publishAt) > Date.now());

  const payload: PublishedWebsitePayload = {
    ...mumoData,
    settings: {
      ...settings,
      siteSlug: slug,
    },
  };

  const publishedMap = readJsonStorage<Record<string, DemoPublicationRecord>>(
    DEMO_PUBLISHED_STORAGE_KEY,
    {}
  );

  // Remove stale slug pointing to this same branch
  for (const [existingSlug, record] of Object.entries(publishedMap)) {
    if (record.payload.branch.id === mumoData.branch.id && existingSlug !== slug) {
      delete publishedMap[existingSlug];
    }
  }

  const existing = publishedMap[slug];
  publishedMap[slug] = {
    payload: isScheduled && existing ? existing.payload : payload,
    publishedAt: isScheduled ? existing?.publishedAt ?? null : nowIso,
    scheduledAt: isScheduled ? publishAt ?? null : null,
    scheduledPayload: isScheduled ? payload : null,
  };

  writeJsonStorage(DEMO_PUBLISHED_STORAGE_KEY, publishedMap);

  return {
    publishedAt: publishedMap[slug].publishedAt,
    scheduledAt: publishedMap[slug].scheduledAt,
  };
}

export async function loadPublishedWebsite(
  siteSlug: string
): Promise<PublishedWebsitePayload | null> {
  const cleanSlug = slugify(siteSlug);
  if (!cleanSlug) return null;

if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase.rpc('get_published_site', {
        p_address: cleanSlug,
      });
      if (!error && data) {
        const rawPayload = data as PublishedWebsitePayload;
        const extracted = extractCustomMeta(
          rawPayload.settings?.itemOverrides as Record<string, unknown> | undefined
        );
        return {
          ...rawPayload,
          settings: mergeSettingsWithDefaults(
            {
              ...rawPayload.settings,
              itemOverrides: extracted.itemOverrides,
              customItems: rawPayload.settings?.customItems ?? extracted.customItems,
              customGroups: rawPayload.settings?.customGroups ?? extracted.customGroups,
            },
            rawPayload
          ),
        };
      }
    } catch {
      // Fall back to local demo published sites
    }
  }
  const publishedMap = readJsonStorage<Record<string, DemoPublicationRecord>>(
    DEMO_PUBLISHED_STORAGE_KEY,
    {}
  );
  const record = publishedMap[cleanSlug];
  if (record) {
    if (
      record.scheduledAt &&
      Date.parse(record.scheduledAt) <= Date.now() &&
      record.scheduledPayload
    ) {
      const updated: DemoPublicationRecord = {
        payload: record.scheduledPayload,
        publishedAt: record.scheduledAt,
        scheduledAt: null,
        scheduledPayload: null,
      };
      publishedMap[cleanSlug] = updated;
      writeJsonStorage(DEMO_PUBLISHED_STORAGE_KEY, publishedMap);
      return {
        ...updated.payload,
        settings: mergeSettingsWithDefaults(updated.payload.settings, updated.payload),
      };
    }
    return {
      ...record.payload,
      settings: mergeSettingsWithDefaults(record.payload.settings, record.payload),
    };
  }

  // Fallback prebuilt demo URLs so default slugs or /s/mumo-cafe work out of the box
  for (const profile of Object.values(DEMO_PROFILES)) {
    const defaults = createInitialWebsiteSettings(profile, { withDemoMedia: true });
    if (
      defaults.siteSlug === cleanSlug ||
      (cleanSlug === 'mumo-cafe' && profile.organisation.businessType === 'restaurant')
    ) {
      return {
        ...profile,
        settings: { ...defaults, siteSlug: cleanSlug },
      };
    }
  }

  return null;
}

// ---------- Override Resolution Helpers (Website-only overrides on top of Mumo POS) ----------

export function sanitizeHttpsUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

export function buildWhatsappHref(raw: string): string | null {
  const https = sanitizeHttpsUrl(raw);
  if (https) {
    const host = new URL(https).hostname.toLowerCase();
    if (host === 'wa.me' || host === 'whatsapp.com' || host.endsWith('.whatsapp.com')) {
      return https;
    }
  }
  const digits = raw.replace(/\D/g, '');
  return digits ? `https://wa.me/${digits}` : null;
}

export function buildDirectionsHref(directionsUrl: string, address: string): string | null {
  const custom = sanitizeHttpsUrl(directionsUrl);
  if (custom) return custom;
  const cleanAddress = address.trim();
  if (!cleanAddress) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(cleanAddress)}`;
}

export function resolveBusinessDetails(data: MumoWorkspaceData, settings: WebsiteSettings) {
  const businessName =
    settings.businessOverrides.businessName?.trim() || data.organisation.businessName;
  const branchName =
    settings.businessOverrides.branchName?.trim() || data.branch.branchName;
  const address =
    settings.businessOverrides.address?.trim() || data.branch.address;
  const phone =
    settings.businessOverrides.phone?.trim() || data.branch.phone;
  const email =
    settings.businessOverrides.email?.trim() || data.branch.email;
  const businessType =
    settings.businessOverrides.businessType ?? data.organisation.businessType;
  const whatsappRaw = settings.whatsapp || phone;
  const whatsappHref = buildWhatsappHref(whatsappRaw);
  const directionsHref = buildDirectionsHref(settings.directionsUrl, address);

  const socials = SOCIAL_PLATFORMS.flatMap(({ key, label }) => {
    const raw = settings.socialOverrides[key] || data.organisation.socials[key] || '';
    const url = sanitizeHttpsUrl(raw);
    return url ? [{ key, label, url }] : [];
  });

  return {
    businessName,
    branchName,
    address,
    phone,
    email,
    businessType,
    whatsappRaw,
    whatsappHref,
    directionsHref,
    socials,
  };
}

export interface ResolvedBusinessHour extends BusinessHour {
  isOverridden: boolean;
}

export function resolveHours(
  data: MumoWorkspaceData,
  settings: WebsiteSettings
): ResolvedBusinessHour[] {
  const hoursByDay = new Map<number, BusinessHour>();
  for (const hour of data.hours) {
    hoursByDay.set(hour.dayOfWeek, hour);
  }

  return STANDARD_WEEK_DAYS.map(({ dayOfWeek, day }) => {
    const baseHour: BusinessHour = hoursByDay.get(dayOfWeek) ?? {
      dayOfWeek,
      day,
      isOpen: false,
      open: '09:00',
      close: '17:00',
    };

    const override = settings.hoursOverrides[dayOfWeek];
    if (!override) {
      return { ...baseHour, isOverridden: false };
    }
    const isOpen = override.isOpen ?? baseHour.isOpen;
    const open = override.open ?? baseHour.open;
    const close = override.close ?? baseHour.close;
    const isOverridden =
      isOpen !== baseHour.isOpen || open !== baseHour.open || close !== baseHour.close;

    return {
      ...baseHour,
      isOpen,
      open,
      close,
      isOverridden,
    };
  });
}

export function resolveCatalogueGroups(
  data: MumoWorkspaceData,
  settings: WebsiteSettings
): MenuGroup[] {
  const customGroups = settings.customGroups ?? [];
  const merged = [...data.groups, ...customGroups];
  return merged.sort((a, b) => a.sortOrder - b.sortOrder);
}

export interface ResolvedCatalogueItem extends CatalogueItem {
  isOverridden: boolean;
  isCustom?: boolean;
  images: string[];
}

export function resolveCatalogueItems(
  data: MumoWorkspaceData,
  settings: WebsiteSettings
): ResolvedCatalogueItem[] {
  const normalizedImages = normalizeItemImages(
    settings.itemImages as Record<string, string | string[]> | undefined
  );

  const posItems: ResolvedCatalogueItem[] = data.items.map((item) => {
    const override = settings.itemOverrides[item.id];
    const images = normalizedImages[item.id] ?? [];

    if (!override) {
      return { ...item, isOverridden: false, isCustom: false, images };
    }

    const name = override.name !== undefined && override.name !== '' ? override.name : item.name;
    const description =
      override.description !== undefined ? override.description : item.description;
    const price =
      override.price !== undefined && Number.isFinite(override.price)
        ? override.price
        : item.price;
    const available =
      override.available !== undefined ? override.available : item.available;
    const durationMinutes =
      override.durationMinutes !== undefined ? override.durationMinutes : item.durationMinutes;
    const stockStatus =
      override.stockStatus !== undefined ? override.stockStatus : item.stockStatus;
    const amenities =
      override.amenities !== undefined ? override.amenities : item.amenities;
    const unitLabel =
      override.unitLabel !== undefined ? override.unitLabel : item.unitLabel;

    const isOverridden =
      name !== item.name ||
      description !== item.description ||
      price !== item.price ||
      available !== item.available ||
      durationMinutes !== item.durationMinutes ||
      stockStatus !== item.stockStatus;

    return {
      ...item,
      name,
      description,
      price,
      available,
      durationMinutes,
      stockStatus,
      amenities,
      unitLabel,
      isOverridden,
      isCustom: false,
      images,
    };
  });

  const customItems: ResolvedCatalogueItem[] = (settings.customItems ?? []).map((item) => ({
    ...item,
    isOverridden: false,
    isCustom: true,
    images: normalizedImages[item.id] ?? [],
  }));

  return [...posItems, ...customItems];
}

export function formatCurrency(currency: string, amount: number): string {
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: currency || 'UGX',
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency || 'UGX'} ${amount.toLocaleString()}`;
  }
}

export function formatPromoDates(
  startsAt: string | null,
  endsAt: string | null,
  timezone: string
): string {
  if (!startsAt || !endsAt) return 'Limited-time offer';
  const start = Date.parse(startsAt);
  const end = Date.parse(endsAt);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return 'Date details from Mumo';
  const fmt = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: timezone });
  return `${fmt.format(start)} – ${fmt.format(end)}`;
}