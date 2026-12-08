import type { ChangeEvent } from 'react';
import { DEMO_PROFILES } from '../data/demoData';
import { createInitialWebsiteSettings, slugify } from '../data/demoWebsite';
import {
  BUSINESS_TYPE_LABELS,
  FONT_OPTIONS,
  SOCIAL_PLATFORMS,
  WEBSITE_TEMPLATES,
  getAddItemLabel,
  getBusinessCategory,
  getCatalogueNoun,
  getTemplateSubtitle,
  isBeautyBusiness,
  isFoodBusiness,
  isHospitalBusiness,
  isHotelBusiness,
  isRetailBusiness,
} from '../data/presets';
import {
  STYLE_PRESETS,
  getDefaultPreset,
} from '../lib/presets';
import {
  formatCurrency,
  formatPromoDates,
  resolveBusinessDetails,
  resolveCatalogueGroups,
  resolveCatalogueItems,
  resolveHours,
} from '../lib/website';
import type {
  BusinessType,
  CatalogueItem,
  FontChoice,
  HoursOverride,
  ItemOverride,
  MenuGroup,
  MumoWorkspaceData,
  WebsiteSettings,
} from '../types';
import { Icon } from './Icons';

interface OverrideInputProps {
  label: string;
  source: string;
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  type?: 'text' | 'tel' | 'email' | 'url';
  placeholder?: string;
  emptyHint?: string;
}

function OverrideInput({
  label,
  source,
  value,
  onChange,
  type = 'text',
  placeholder,
  emptyHint,
}: OverrideInputProps) {
  const isOverridden = value !== undefined;
  const inputValue = isOverridden ? value : source;
  const isEmpty = isOverridden && inputValue.trim() === '';

  return (
    <div className="website-override-field">
      <label className="field">
        <span>
          <span>{label}</span>
          <small className={isOverridden ? 'badge-override' : 'badge-mumo'}>
            {isOverridden ? 'Website version' : 'From Mumo'}
          </small>
        </span>
        <input
          type={type}
          value={inputValue}
          placeholder={placeholder || `Enter ${label.toLowerCase()}`}
          onChange={(e) => onChange(e.target.value)}
        />
      </label>
      {isEmpty && (
        <span className="field-empty-hint">{emptyHint || `Enter ${label.toLowerCase()}`}</span>
      )}
      {isOverridden && (
        <button type="button" className="text-button" onClick={() => onChange(undefined)}>
          <Icon name="reset" size={11} />
          <span>Use Mumo value</span>
        </button>
      )}
    </div>
  );
}

function ReadOnlyField({ label, value }: { label: string; value: string }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input className="read-only-field" value={value} readOnly placeholder="Not set in Mumo" />
    </label>
  );
}

interface ImageUploaderProps {
  label: string;
  imageUrl: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onClear?: () => void;
  aspect?: 'square' | 'wide';
}

function ImageUploader({
  label,
  imageUrl,
  onChange,
  onClear,
  aspect = 'square',
}: ImageUploaderProps) {
  return (
    <div className="image-upload-wrap">
      <label className={`image-upload ${aspect}`}>
        {imageUrl ? (
          <img src={imageUrl} alt={`${label} preview`} />
        ) : (
          <span className="image-upload-empty">
            <Icon name="image" size={20} />
            <span>No image added</span>
          </span>
        )}
        <span className="image-upload-action">{imageUrl ? 'Change image' : `Add ${label}`}</span>
        <input
          type="file"
          accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
          onChange={onChange}
        />
      </label>
      {imageUrl && onClear && (
        <button type="button" className="text-button clear-image-button" onClick={onClear}>
          Remove photo
        </button>
      )}
    </div>
  );
}

interface MultiImageUploaderProps {
  itemName: string;
  images: string[];
  onAddImages: (event: ChangeEvent<HTMLInputElement>) => void;
  onRemoveImage: (imageUrl: string) => void;
}

function MultiImageUploader({
  itemName,
  images,
  onAddImages,
  onRemoveImage,
}: MultiImageUploaderProps) {
  return (
    <div className="multi-image-uploader">
      <div className="multi-image-strip">
        {images.map((imgUrl, idx) => (
          <div key={`${imgUrl}-${idx}`} className="multi-image-thumb">
            <img src={imgUrl} alt={`${itemName} photo ${idx + 1}`} />
            <button
              type="button"
              className="multi-image-remove"
              aria-label={`Remove photo ${idx + 1}`}
              onClick={() => onRemoveImage(imgUrl)}
            >
              ×
            </button>
          </div>
        ))}

        <label className="multi-image-add" title="Add one or more photos">
          <Icon name="plus" size={16} />
          <span>{images.length > 0 ? 'Add more' : 'Add photos'}</span>
          <input
            type="file"
            multiple
            accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
            onChange={onAddImages}
          />
        </label>
      </div>
      <span className="multi-image-count">
        {images.length === 0
          ? 'No photos added yet'
          : `${images.length} photo${images.length === 1 ? '' : 's'} attached`}
      </span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 1. Business & Hours Panel
// ---------------------------------------------------------------------------

interface BusinessPanelProps {
  data: MumoWorkspaceData;
  settings: WebsiteSettings;
  updateSettings: (patch: Partial<WebsiteSettings>) => void;
  missingRequirements: string[];
  onRefresh: () => void;
  isRefreshing: boolean;
  canRefreshFromMumo: boolean;
}

export function BusinessPanel({
  data,
  settings,
  updateSettings,
  missingRequirements,
  onRefresh,
  isRefreshing,
  canRefreshFromMumo,
}: BusinessPanelProps) {
  const effectiveBusinessType =
    settings.businessOverrides.businessType ?? data.organisation.businessType;
  const isBusinessTypeOverridden =
    settings.businessOverrides.businessType !== undefined &&
    settings.businessOverrides.businessType !== data.organisation.businessType;

  const resolvedHours = resolveHours(data, settings);

  function setBusinessOverride(
    key: 'businessName' | 'branchName' | 'address' | 'phone' | 'email',
    nextValue: string | undefined,
    mumoValue: string
  ) {
    const nextOverrides = { ...settings.businessOverrides };
    if (nextValue === undefined || nextValue === mumoValue) {
      delete nextOverrides[key];
    } else {
      nextOverrides[key] = nextValue;
    }
    updateSettings({ businessOverrides: nextOverrides });
  }

  function handleBusinessTypeChange(nextType: BusinessType | undefined) {
    const nextOverrides = { ...settings.businessOverrides };
    const resolvedType = nextType ?? data.organisation.businessType;

    if (nextType === undefined || nextType === data.organisation.businessType) {
      delete nextOverrides.businessType;
    } else {
      nextOverrides.businessType = nextType;
    }

    const recommendedPreset = getDefaultPreset(resolvedType);
    updateSettings({
      businessOverrides: nextOverrides,
      presetId: recommendedPreset.id,
      primaryColor: recommendedPreset.primaryColor,
      accentColor: recommendedPreset.accentColor,
      backgroundColor: recommendedPreset.backgroundColor,
      textColor: recommendedPreset.textColor,
      fontFamily: recommendedPreset.fontFamily,
    });
  }

  function updateDayHour(
    dayOfWeek: number,
    patch: HoursOverride,
    mumoHour: { isOpen: boolean; open: string; close: string }
  ) {
    const current = settings.hoursOverrides[dayOfWeek] ?? {};
    const merged: HoursOverride = {
      isOpen: patch.isOpen ?? current.isOpen ?? mumoHour.isOpen,
      open: patch.open ?? current.open ?? mumoHour.open,
      close: patch.close ?? current.close ?? mumoHour.close,
    };

    const matchesMumo =
      merged.isOpen === mumoHour.isOpen &&
      merged.open === mumoHour.open &&
      merged.close === mumoHour.close;

    const nextOverrides = { ...settings.hoursOverrides };
    if (matchesMumo) {
      delete nextOverrides[dayOfWeek];
    } else {
      nextOverrides[dayOfWeek] = merged;
    }

    updateSettings({ hoursOverrides: nextOverrides });
  }

  function resetDayHour(dayOfWeek: number) {
    const nextOverrides = { ...settings.hoursOverrides };
    delete nextOverrides[dayOfWeek];
    updateSettings({ hoursOverrides: nextOverrides });
  }

  return (
    <div className="panel-section">
      <div className="section-heading-row">
        <div className="section-intro">
          <span className="section-number">01</span>
          <div>
            <h3>Business details</h3>
            <p>Values start from Mumo. Edits here apply to your website only.</p>
          </div>
        </div>
        {canRefreshFromMumo && (
          <button
            type="button"
            className="subtle-button refresh-mumo-button"
            disabled={isRefreshing}
            onClick={onRefresh}
          >
            {isRefreshing ? 'Refreshing...' : 'Refresh from Mumo'}
          </button>
        )}
      </div>

      <div className="sync-status-note">
        <Icon name="check" size={15} />
        <span>Mumo POS remains the source of truth; website edits never alter POS records.</span>
      </div>

      <div className="field-grid synced-fields">
        <OverrideInput
          label="Business name"
          source={data.organisation.businessName}
          value={settings.businessOverrides.businessName}
          placeholder="Enter name"
          emptyHint="Enter name"
          onChange={(val) =>
            setBusinessOverride('businessName', val, data.organisation.businessName)
          }
        />

        <div className="website-override-field">
          <label className="field">
            <span>
              <span>Business type &amp; template</span>
              <small className={isBusinessTypeOverridden ? 'badge-override' : 'badge-mumo'}>
                {isBusinessTypeOverridden ? 'Website version' : 'From Mumo'}
              </small>
            </span>
            <select
              value={effectiveBusinessType}
              onChange={(e) => handleBusinessTypeChange(e.target.value as BusinessType)}
            >
              {(Object.entries(BUSINESS_TYPE_LABELS) as Array<[BusinessType, string]>).map(
                ([typeKey, label]) => (
                  <option key={typeKey} value={typeKey}>
                    {label}
                  </option>
                )
              )}
            </select>
          </label>
          {isBusinessTypeOverridden && (
            <button
              type="button"
              className="text-button"
              onClick={() => handleBusinessTypeChange(undefined)}
            >
              <Icon name="reset" size={11} />
              <span>Use Mumo value ({BUSINESS_TYPE_LABELS[data.organisation.businessType]})</span>
            </button>
          )}
        </div>

        <OverrideInput
          label="Branch"
          source={data.branch.branchName}
          value={settings.businessOverrides.branchName}
          placeholder="Enter branch name"
          onChange={(val) => setBusinessOverride('branchName', val, data.branch.branchName)}
        />
        <OverrideInput
          label="Address"
          source={data.branch.address}
          value={settings.businessOverrides.address}
          placeholder="Enter street address"
          onChange={(val) => setBusinessOverride('address', val, data.branch.address)}
        />
        <OverrideInput
          label="Phone"
          type="tel"
          source={data.branch.phone}
          value={settings.businessOverrides.phone}
          placeholder="Enter phone number"
          onChange={(val) => setBusinessOverride('phone', val, data.branch.phone)}
        />
        <OverrideInput
          label="Email"
          type="email"
          source={data.branch.email}
          value={settings.businessOverrides.email}
          placeholder="Enter email address"
          onChange={(val) => setBusinessOverride('email', val, data.branch.email)}
        />
        <ReadOnlyField label="Currency" value={data.branch.currency} />
        <ReadOnlyField label="Time zone" value={data.branch.timezone} />
      </div>

      <div className="section-divider" />

      <div className="section-intro">
        <span className="section-number">02</span>
        <div>
          <h3>Opening hours</h3>
          <p>All 7 days synced from Mumo. Customise any day for the website or restore Mumo hours.</p>
        </div>
      </div>

      <div className="hours-list">
        {resolvedHours.map((hour) => {
          const mumoBase = data.hours.find((h) => h.dayOfWeek === hour.dayOfWeek) ?? {
            dayOfWeek: hour.dayOfWeek,
            day: hour.day,
            isOpen: false,
            open: '09:00',
            close: '17:00',
          };

          return (
            <div key={hour.dayOfWeek} className="hours-row">
              <div className="hours-row-left">
                <label className="day-toggle">
                  <input
                    type="checkbox"
                    checked={hour.isOpen}
                    onChange={(e) =>
                      updateDayHour(hour.dayOfWeek, { isOpen: e.target.checked }, mumoBase)
                    }
                  />
                  <span>{hour.day}</span>
                </label>
                {hour.isOverridden && (
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => resetDayHour(hour.dayOfWeek)}
                  >
                    Use Mumo ({mumoBase.isOpen ? `${mumoBase.open}–${mumoBase.close}` : 'Closed'})
                  </button>
                )}
              </div>

              {hour.isOpen ? (
                <div className="time-range">
                  <input
                    type="time"
                    aria-label={`${hour.day} opening time`}
                    value={hour.open}
                    onChange={(e) =>
                      updateDayHour(hour.dayOfWeek, { open: e.target.value }, mumoBase)
                    }
                  />
                  <span>to</span>
                  <input
                    type="time"
                    aria-label={`${hour.day} closing time`}
                    value={hour.close}
                    onChange={(e) =>
                      updateDayHour(hour.dayOfWeek, { close: e.target.value }, mumoBase)
                    }
                  />
                </div>
              ) : (
                <span className="closed-label">Closed</span>
              )}
            </div>
          );
        })}
        <span className="field-help">Times are displayed in {data.branch.timezone}.</span>
      </div>

      {missingRequirements.length > 0 && (
        <div className="publish-requirements" role="status">
          <strong>Complete this branch before publishing</strong>
          <span>{missingRequirements.join(' and ')} must be provided before publishing.</span>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. Brand & Design Panel (5 Templates, Presets, Colours, Photos, Links)
// ---------------------------------------------------------------------------

interface DesignPanelProps {
  data: MumoWorkspaceData;
  settings: WebsiteSettings;
  updateSettings: (patch: Partial<WebsiteSettings>) => void;
  onImageUpload: (slot: string, event: ChangeEvent<HTMLInputElement>) => void;
}

export function DesignPanel({
  data,
  settings,
  updateSettings,
  onImageUpload,
}: DesignPanelProps) {
  const effectiveBusinessType =
    settings.businessOverrides.businessType ?? data.organisation.businessType;
  const activeCategory = getBusinessCategory(effectiveBusinessType);
  const activeTemplate =
    WEBSITE_TEMPLATES.find((t) => t.id === activeCategory) ?? WEBSITE_TEMPLATES[0];

  const recommendedPresets = STYLE_PRESETS.filter((p) =>
    p.recommendedFor?.includes(activeCategory)
  );
  const otherPresets = STYLE_PRESETS.filter((p) => !p.recommendedFor?.includes(activeCategory));

  function applyPreset(presetId: string) {
    const preset = STYLE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    updateSettings({
      presetId: preset.id,
      primaryColor: preset.primaryColor,
      accentColor: preset.accentColor,
      backgroundColor: preset.backgroundColor,
      textColor: preset.textColor,
      fontFamily: preset.fontFamily,
    });
  }

  function applyTemplate(templateId: (typeof WEBSITE_TEMPLATES)[number]['id']) {
    const tpl = WEBSITE_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;

    const preset = getDefaultPreset(tpl.businessType);
    const nextOverrides = { ...settings.businessOverrides };
    if (tpl.businessType === data.organisation.businessType) {
      delete nextOverrides.businessType;
    } else {
      nextOverrides.businessType = tpl.businessType;
    }

    updateSettings({
      businessOverrides: nextOverrides,
      presetId: preset.id,
      primaryColor: preset.primaryColor,
      accentColor: preset.accentColor,
      backgroundColor: preset.backgroundColor,
      textColor: preset.textColor,
      fontFamily: preset.fontFamily,
      tagline: tpl.defaultTagline,
      about: tpl.defaultAbout,
      heroImageUrl: tpl.defaultHeroUrl,
    });
  }

  function loadTemplateSampleItems(templateId: (typeof WEBSITE_TEMPLATES)[number]['id']) {
    const tpl = WEBSITE_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    const sampleProfile = DEMO_PROFILES[tpl.demoKey];
    const sampleDefaults = createInitialWebsiteSettings(sampleProfile, { withDemoMedia: true });

    const hiddenPosOverrides = { ...settings.itemOverrides };
    for (const posItem of data.items) {
      hiddenPosOverrides[posItem.id] = {
        ...(hiddenPosOverrides[posItem.id] ?? {}),
        available: false,
      };
    }

    const customGroups = sampleProfile.groups.map((g, idx) => ({
      ...g,
      id: `tpl-${tpl.id}-${g.id}`,
      sortOrder: idx,
    }));

    const customItems = sampleProfile.items.map((item) => ({
      ...item,
      id: `tpl-${tpl.id}-${item.id}`,
      groupId: `tpl-${tpl.id}-${item.groupId}`,
    }));

    const nextImages = { ...settings.itemImages };
    for (const item of sampleProfile.items) {
      const imgs = sampleDefaults.itemImages[item.id];
      if (imgs && imgs.length > 0) {
        nextImages[`tpl-${tpl.id}-${item.id}`] = imgs;
      }
    }

    updateSettings({
      itemOverrides: hiddenPosOverrides,
      customGroups,
      customItems,
      itemImages: nextImages,
      featuredItemIds: customItems.filter((i) => i.isTopSeller).map((i) => i.id),
    });
  }

  function restoreMumoItems() {
    const cleanedOverrides = { ...settings.itemOverrides };
    for (const posItem of data.items) {
      if (cleanedOverrides[posItem.id]) {
        const copy = { ...cleanedOverrides[posItem.id] };
        delete copy.available;
        if (Object.keys(copy).length === 0) {
          delete cleanedOverrides[posItem.id];
        } else {
          cleanedOverrides[posItem.id] = copy;
        }
      }
    }
    updateSettings({
      itemOverrides: cleanedOverrides,
      customGroups: [],
      customItems: [],
      featuredItemIds: data.items.filter((i) => i.isTopSeller).map((i) => i.id),
    });
  }

  const hasTemplateSamplesLoaded = (settings.customItems ?? []).some((item) =>
    item.id.startsWith('tpl-')
  );

  return (
    <div className="panel-section">
      <div className="section-intro">
        <span className="section-number">01</span>
        <div>
          <h3>Choose a website template (5 models)</h3>
          <p>Each business model has its own page layout, cards, colours, and actions.</p>
        </div>
      </div>

      <div className="template-picker-grid">
        {WEBSITE_TEMPLATES.map((tpl) => {
          const isSelected = activeCategory === tpl.id;
          return (
            <button
              key={tpl.id}
              type="button"
              className={`template-option-card ${isSelected ? 'selected' : ''}`}
              onClick={() => applyTemplate(tpl.id)}
            >
              <div className="template-option-head">
                <strong>{tpl.title}</strong>
                <span className="template-option-badge">{tpl.badge}</span>
              </div>
              <small>{tpl.description}</small>
            </button>
          );
        })}
      </div>

      <div className="template-sample-bar">
        <span>
          Active template: <strong>{activeTemplate.title}</strong>
        </span>
        <div className="template-sample-actions">
          <button
            type="button"
            className="subtle-button"
            onClick={() => loadTemplateSampleItems(activeTemplate.id)}
          >
            Load sample {activeTemplate.title.toLowerCase()} items
          </button>
          {hasTemplateSamplesLoaded && (
            <button type="button" className="text-button" onClick={restoreMumoItems}>
              Restore Mumo POS items
            </button>
          )}
        </div>
      </div>

      <div className="section-divider" />

      <div className="section-intro">
        <span className="section-number">02</span>
        <div>
          <h3>Website identity &amp; copy</h3>
          <p>
            Customise the headline and story for{' '}
            {BUSINESS_TYPE_LABELS[effectiveBusinessType].toLowerCase()}.
          </p>
        </div>
      </div>

      <label className="field">
        <span>Website address (/s/...)</span>
        <input
          type="text"
          value={settings.siteSlug}
          placeholder="your-business"
          onChange={(e) => updateSettings({ siteSlug: slugify(e.target.value) })}
        />
      </label>

      <label className="field">
        <span>Hero headline / tagline</span>
        <input
          type="text"
          value={settings.tagline}
          placeholder="A bold welcome for your customers"
          onChange={(e) => updateSettings({ tagline: e.target.value })}
        />
      </label>

      <label className="field">
        <span>About your business</span>
        <textarea
          rows={3}
          value={settings.about}
          placeholder="Tell customers what makes your business special..."
          onChange={(e) => updateSettings({ about: e.target.value })}
        />
      </label>

      <div className="section-divider" />

      <div className="section-intro">
        <span className="section-number">03</span>
        <div>
          <h3>
            Recommended presets for {BUSINESS_TYPE_LABELS[effectiveBusinessType]}
          </h3>
          <p>Tailored palette &amp; typography for this business model, or pick any style below.</p>
        </div>
      </div>

      <div className="preset-grid">
        {recommendedPresets.map((preset) => {
          const isSelected = settings.presetId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              className={`preset-card ${isSelected ? 'selected' : ''}`}
              onClick={() => applyPreset(preset.id)}
            >
              <span className="preset-swatches" aria-hidden="true">
                <span style={{ background: preset.primaryColor }} />
                <span style={{ background: preset.accentColor }} />
                <span style={{ background: preset.backgroundColor }} />
              </span>
              <span className="preset-copy">
                <strong>{preset.name}</strong>
                <small>{preset.subtitle}</small>
              </span>
            </button>
          );
        })}
      </div>

      {otherPresets.length > 0 && (
        <details className="other-presets-details">
          <summary>More style presets ({otherPresets.length})</summary>
          <div className="preset-grid" style={{ marginTop: 10 }}>
            {otherPresets.map((preset) => {
              const isSelected = settings.presetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  className={`preset-card ${isSelected ? 'selected' : ''}`}
                  onClick={() => applyPreset(preset.id)}
                >
                  <span className="preset-swatches" aria-hidden="true">
                    <span style={{ background: preset.primaryColor }} />
                    <span style={{ background: preset.accentColor }} />
                    <span style={{ background: preset.backgroundColor }} />
                  </span>
                  <span className="preset-copy">
                    <strong>{preset.name}</strong>
                    <small>{preset.subtitle}</small>
                  </span>
                </button>
              );
            })}
          </div>
        </details>
      )}

      <div className="field-grid" style={{ marginTop: 12 }}>
        <label className="field">
          <span>Website font</span>
          <select
            value={settings.fontFamily}
            onChange={(e) =>
              updateSettings({ presetId: 'custom', fontFamily: e.target.value as FontChoice })
            }
          >
            {FONT_OPTIONS.map((font) => (
              <option key={font} value={font}>
                {font}
              </option>
            ))}
          </select>
        </label>

        <label className="visibility-toggle">
          <input
            type="checkbox"
            checked={settings.showPrices}
            onChange={(e) => updateSettings({ showPrices: e.target.checked })}
          />
          <span>Show prices on website</span>
        </label>
      </div>

      <div className="color-grid">
        {(
          [
            ['primaryColor', 'Brand colour'],
            ['accentColor', 'Accent colour'],
            ['backgroundColor', 'Page background'],
            ['textColor', 'Text colour'],
          ] as const
        ).map(([key, label]) => (
          <label key={key} className="color-field">
            <span>{label}</span>
            <span className="color-input-wrap">
              <input
                type="color"
                value={settings[key]}
                onChange={(e) => updateSettings({ presetId: 'custom', [key]: e.target.value })}
              />
              <span>{settings[key]}</span>
            </span>
          </label>
        ))}
      </div>

      <div className="section-divider" />

      <div className="section-intro">
        <span className="section-number">04</span>
        <div>
          <h3>Logo &amp; hero photography</h3>
          <p>PNG, JPG or WebP up to 2 MB. Clean brand fallbacks apply if left blank.</p>
        </div>
      </div>

      <div className="website-images">
        <div>
          <span className="upload-title">Business logo</span>
          <ImageUploader
            label="logo"
            imageUrl={settings.logoUrl}
            onChange={(e) => onImageUpload('logo', e)}
            onClear={() => updateSettings({ logoUrl: '' })}
          />
        </div>
        <div>
          <span className="upload-title">Hero cover photo</span>
          <ImageUploader
            label="cover photo"
            aspect="wide"
            imageUrl={settings.heroImageUrl}
            onChange={(e) => onImageUpload('hero', e)}
            onClear={() => updateSettings({ heroImageUrl: '' })}
          />
        </div>
      </div>

      <div className="section-divider" />

      <div className="section-intro">
        <span className="section-number">05</span>
        <div>
          <h3>Contact &amp; social links</h3>
          <p>Links start from Mumo. Blank social handles stay hidden on the site.</p>
        </div>
      </div>

      <div className="field-grid">
        <OverrideInput
          label="WhatsApp number"
          type="tel"
          source={data.branch.phone}
          value={settings.whatsapp === '' ? undefined : settings.whatsapp}
          placeholder="+256 700 000 000"
          onChange={(val) =>
            updateSettings({ whatsapp: val === undefined || val === data.branch.phone ? '' : val })
          }
        />
        <label className="field">
          <span>Google Maps link (optional)</span>
          <input
            type="url"
            value={settings.directionsUrl}
            placeholder="Auto-generated from address"
            onChange={(e) => updateSettings({ directionsUrl: e.target.value })}
          />
        </label>
      </div>

      <div className="field-grid">
        {SOCIAL_PLATFORMS.map(({ key, label, placeholder }) => {
          const source = data.organisation.socials[key] ?? '';
          const rawVal = settings.socialOverrides[key];
          return (
            <OverrideInput
              key={key}
              label={label}
              type="url"
              source={source}
              value={rawVal === '' ? undefined : rawVal}
              placeholder={placeholder}
              onChange={(val) => {
                updateSettings({
                  socialOverrides: {
                    ...settings.socialOverrides,
                    [key]: val === undefined || val === source ? '' : val,
                  },
                });
              }}
            />
          );
        })}
      </div>

      <div className="palette-note">
        <Icon name="sparkle" size={16} />
        <span>Every edit updates the live desktop &amp; mobile preview immediately.</span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. Catalogue / Menu / Services / Rooms / Departments Panel
// ---------------------------------------------------------------------------

interface CataloguePanelProps {
  data: MumoWorkspaceData;
  settings: WebsiteSettings;
  updateSettings: (patch: Partial<WebsiteSettings>) => void;
  onImageUpload: (slot: string, event: ChangeEvent<HTMLInputElement>) => void;
  onRemoveItemImage: (itemId: string, imageUrl: string) => void;
}

function getDefaultItemMetaForBusiness(type: BusinessType): {
  groupName: string;
  groupKind: MenuGroup['kind'];
  itemType: CatalogueItem['itemType'];
  unitLabel?: string;
} {
  if (isFoodBusiness(type)) {
    return { groupName: 'Signature Specials', groupKind: 'food', itemType: 'dish' };
  }
  if (isBeautyBusiness(type)) {
    return { groupName: 'Salon Treatments', groupKind: 'services', itemType: 'service' };
  }
  if (isHotelBusiness(type)) {
    return {
      groupName: 'Rooms & Suites',
      groupKind: 'rooms',
      itemType: 'room',
      unitLabel: '/ night',
    };
  }
  if (isHospitalBusiness(type)) {
    return {
      groupName: 'Medical Services',
      groupKind: 'departments',
      itemType: 'treatment',
      unitLabel: '/ visit',
    };
  }
  return { groupName: 'Featured Products', groupKind: 'products', itemType: 'product' };
}

export function CataloguePanel({
  data,
  settings,
  updateSettings,
  onImageUpload,
  onRemoveItemImage,
}: CataloguePanelProps) {
  const { businessType } = resolveBusinessDetails(data, settings);
  const isBeauty = isBeautyBusiness(businessType);
  const isHotel = isHotelBusiness(businessType);
  const isHospital = isHospitalBusiness(businessType);
  const isRetail = isRetailBusiness(businessType);

  const catalogueNoun = getCatalogueNoun(businessType);
  const addItemLabel = getAddItemLabel(businessType);
  const allGroups = resolveCatalogueGroups(data, settings);
  const allItems = resolveCatalogueItems(data, settings);

  function setItemOverride(
    itemId: string,
    patch: ItemOverride,
    mumoItem: CatalogueItem
  ) {
    const current = settings.itemOverrides[itemId] ?? {};
    const merged: ItemOverride = {
      name: patch.name !== undefined ? patch.name : current.name ?? mumoItem.name,
      description:
        patch.description !== undefined
          ? patch.description
          : current.description ?? mumoItem.description,
      price: patch.price !== undefined ? patch.price : current.price ?? mumoItem.price,
      available:
        patch.available !== undefined ? patch.available : current.available ?? mumoItem.available,
      durationMinutes:
        patch.durationMinutes !== undefined
          ? patch.durationMinutes
          : current.durationMinutes ?? mumoItem.durationMinutes,
      stockStatus:
        patch.stockStatus !== undefined
          ? patch.stockStatus
          : current.stockStatus ?? mumoItem.stockStatus,
      amenities:
        patch.amenities !== undefined ? patch.amenities : current.amenities ?? mumoItem.amenities,
      unitLabel:
        patch.unitLabel !== undefined ? patch.unitLabel : current.unitLabel ?? mumoItem.unitLabel,
    };

    const matchesMumo =
      merged.name === mumoItem.name &&
      merged.description === mumoItem.description &&
      merged.price === mumoItem.price &&
      merged.available === mumoItem.available &&
      merged.durationMinutes === mumoItem.durationMinutes &&
      merged.stockStatus === mumoItem.stockStatus &&
      merged.unitLabel === mumoItem.unitLabel;

    const nextOverrides = { ...settings.itemOverrides };
    if (matchesMumo) {
      delete nextOverrides[itemId];
    } else {
      nextOverrides[itemId] = merged;
    }

    updateSettings({ itemOverrides: nextOverrides });
  }

  function resetItem(itemId: string) {
    const nextOverrides = { ...settings.itemOverrides };
    delete nextOverrides[itemId];
    updateSettings({ itemOverrides: nextOverrides });
  }

  function handleAddCustomItem(targetGroupId?: string) {
    const defaults = getDefaultItemMetaForBusiness(businessType);
    const nextGroups = [...(settings.customGroups ?? [])];
    let groupId = targetGroupId ?? allGroups[0]?.id;

    if (!groupId) {
      groupId = `custom-grp-${Date.now()}`;
      nextGroups.push({
        id: groupId,
        name: defaults.groupName,
        kind: defaults.groupKind,
        sortOrder: allGroups.length,
      });
    }

    const newItemId = `custom-item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const newItem: CatalogueItem = {
      id: newItemId,
      groupId,
      name: '',
      description: '',
      price: 0,
      itemType: defaults.itemType,
      durationMinutes: isBeauty || isHospital ? 30 : null,
      available: true,
      stockStatus: isRetail ? 'in_stock' : null,
      isTopSeller: false,
      amenities: isHotel ? ['Wi-Fi', 'Breakfast'] : undefined,
      unitLabel: defaults.unitLabel,
    };

    updateSettings({
      customGroups: nextGroups,
      customItems: [...(settings.customItems ?? []), newItem],
    });
  }

  function updateCustomItem(itemId: string, patch: Partial<CatalogueItem>) {
    const nextCustom = (settings.customItems ?? []).map((item) =>
      item.id === itemId ? { ...item, ...patch } : item
    );
    updateSettings({ customItems: nextCustom });
  }

  function deleteCustomItem(itemId: string) {
    const nextCustom = (settings.customItems ?? []).filter((item) => item.id !== itemId);
    const nextImages = { ...settings.itemImages };
    delete nextImages[itemId];
    updateSettings({
      customItems: nextCustom,
      itemImages: nextImages,
      featuredItemIds: settings.featuredItemIds.filter((id) => id !== itemId),
    });
  }

  return (
    <div className="panel-section">
      <div className="section-heading-row">
        <div className="section-intro">
          <span className="section-number">01</span>
          <div>
            <h3>{catalogueNoun}</h3>
            <p>{getTemplateSubtitle(businessType)}</p>
          </div>
        </div>
        <button
          type="button"
          className="subtle-button"
          onClick={() => handleAddCustomItem()}
        >
          <Icon name="plus" size={14} />
          <span>{addItemLabel}</span>
        </button>
      </div>

      <div className="sync-status-note">
        <Icon name="check" size={15} />
        <span>
          Items sync from Mumo POS. Upload multiple photos per item or add unlimited extra website
          items below.
        </span>
      </div>

      <div className="catalogue-editor-list">
        {allGroups.map((group) => {
          const groupItems = allItems.filter((item) => item.groupId === group.id);
          return (
            <section key={group.id} className="catalogue-group">
              <div className="catalogue-group-header">
                <h4>{group.name}</h4>
                <span className="catalogue-group-count">
                  {groupItems.length} item{groupItems.length === 1 ? '' : 's'}
                </span>
              </div>

              <div className="catalogue-items-grid">
                {groupItems.map((item) => {
                  const mumoBase = data.items.find((m) => m.id === item.id);
                  const itemImages = settings.itemImages[item.id] ?? [];

                  if (item.isCustom || !mumoBase) {
                    return (
                      <article key={item.id} className="catalogue-editor-item custom-item-card">
                        <MultiImageUploader
                          itemName={item.name || 'New item'}
                          images={itemImages}
                          onAddImages={(e) => onImageUpload(`item:${item.id}`, e)}
                          onRemoveImage={(url) => onRemoveItemImage(item.id, url)}
                        />

                        <div className="catalogue-editor-fields">
                          <div className="catalogue-item-header">
                            <span className="badge-override">Custom website item</span>
                            <button
                              type="button"
                              className="text-button danger-text-button"
                              onClick={() => deleteCustomItem(item.id)}
                            >
                              Remove item
                            </button>
                          </div>

                          <div className="field-grid">
                            <label className="field">
                              <span>Item name</span>
                              <input
                                type="text"
                                value={item.name}
                                placeholder="Enter name"
                                onChange={(e) =>
                                  updateCustomItem(item.id, { name: e.target.value })
                                }
                              />
                            </label>

                            <label className="field">
                              <span>Price ({data.branch.currency})</span>
                              <input
                                type="number"
                                min={0}
                                step={500}
                                value={item.price}
                                onChange={(e) => {
                                  const num = Number(e.target.value);
                                  updateCustomItem(item.id, {
                                    price: Number.isFinite(num) ? Math.max(0, num) : 0,
                                  });
                                }}
                              />
                            </label>
                          </div>

                          <div className="field-grid">
                            <label className="field">
                              <span>Category</span>
                              <select
                                value={item.groupId}
                                onChange={(e) =>
                                  updateCustomItem(item.id, { groupId: e.target.value })
                                }
                              >
                                {allGroups.map((g) => (
                                  <option key={g.id} value={g.id}>
                                    {g.name}
                                  </option>
                                ))}
                              </select>
                            </label>

                            {(isBeauty || isHospital) && (
                              <label className="field">
                                <span>Duration (mins)</span>
                                <input
                                  type="number"
                                  min={5}
                                  step={5}
                                  value={item.durationMinutes ?? 30}
                                  onChange={(e) =>
                                    updateCustomItem(item.id, {
                                      durationMinutes: Math.max(0, Number(e.target.value) || 0),
                                    })
                                  }
                                />
                              </label>
                            )}

                            {isHotel && (
                              <label className="field">
                                <span>Rate unit</span>
                                <input
                                  type="text"
                                  value={item.unitLabel ?? '/ night'}
                                  placeholder="/ night"
                                  onChange={(e) =>
                                    updateCustomItem(item.id, { unitLabel: e.target.value })
                                  }
                                />
                              </label>
                            )}

                            {isRetail && (
                              <label className="field">
                                <span>Stock status</span>
                                <select
                                  value={item.stockStatus ?? 'in_stock'}
                                  onChange={(e) =>
                                    updateCustomItem(item.id, {
                                      stockStatus: e.target.value as CatalogueItem['stockStatus'],
                                    })
                                  }
                                >
                                  <option value="in_stock">In stock</option>
                                  <option value="low_stock">Low stock</option>
                                  <option value="out_of_stock">Out of stock</option>
                                </select>
                              </label>
                            )}
                          </div>

                          <label className="field">
                            <span>Description</span>
                            <input
                              type="text"
                              value={item.description}
                              placeholder="Describe this item for your visitors..."
                              onChange={(e) =>
                                updateCustomItem(item.id, { description: e.target.value })
                              }
                            />
                          </label>

                          {isHotel && (
                            <label className="field">
                              <span>Amenities (comma-separated)</span>
                              <input
                                type="text"
                                value={(item.amenities ?? []).join(', ')}
                                placeholder="Wi-Fi, Breakfast, Pool Access"
                                onChange={(e) =>
                                  updateCustomItem(item.id, {
                                    amenities: e.target.value
                                      .split(',')
                                      .map((s) => s.trim())
                                      .filter(Boolean),
                                  })
                                }
                              />
                            </label>
                          )}

                          <div className="catalogue-item-meta">
                            <label className="availability-toggle">
                              <input
                                type="checkbox"
                                checked={item.available}
                                onChange={(e) =>
                                  updateCustomItem(item.id, { available: e.target.checked })
                                }
                              />
                              <span>Show on website</span>
                            </label>
                          </div>
                        </div>
                      </article>
                    );
                  }

                  const override = settings.itemOverrides[item.id];
                  const effectiveName = override?.name !== undefined ? override.name : mumoBase.name;
                  const effectiveDesc =
                    override?.description !== undefined
                      ? override.description
                      : mumoBase.description;
                  const effectivePrice = override?.price ?? mumoBase.price;
                  const effectiveAvailable = override?.available ?? mumoBase.available;
                  const isOverridden =
                    override !== undefined &&
                    (effectiveName !== mumoBase.name ||
                      effectiveDesc !== mumoBase.description ||
                      effectivePrice !== mumoBase.price ||
                      effectiveAvailable !== mumoBase.available);

                  return (
                    <article key={item.id} className="catalogue-editor-item">
                      <MultiImageUploader
                        itemName={effectiveName || mumoBase.name}
                        images={itemImages}
                        onAddImages={(e) => onImageUpload(`item:${item.id}`, e)}
                        onRemoveImage={(url) => onRemoveItemImage(item.id, url)}
                      />

                      <div className="catalogue-editor-fields">
                        <div className="catalogue-item-header">
                          <span className={isOverridden ? 'badge-override' : 'badge-mumo'}>
                            {isOverridden ? 'Website version' : 'From Mumo'}
                          </span>
                          {isOverridden && (
                            <button
                              type="button"
                              className="text-button"
                              onClick={() => resetItem(item.id)}
                            >
                              <Icon name="reset" size={11} />
                              <span>Use Mumo value</span>
                            </button>
                          )}
                        </div>

                        <div className="field-grid">
                          <label className="field">
                            <span>Item name</span>
                            <input
                              type="text"
                              value={effectiveName}
                              placeholder="Enter name"
                              onChange={(e) =>
                                setItemOverride(item.id, { name: e.target.value }, mumoBase)
                              }
                            />
                          </label>

                          <label className="field">
                            <span>Website price ({data.branch.currency})</span>
                            <input
                              type="number"
                              min={0}
                              step={500}
                              value={effectivePrice}
                              onChange={(e) => {
                                const num = Number(e.target.value);
                                setItemOverride(
                                  item.id,
                                  { price: Number.isFinite(num) ? Math.max(0, num) : 0 },
                                  mumoBase
                                );
                              }}
                            />
                          </label>
                        </div>

                        <label className="field">
                          <span>Description</span>
                          <input
                            type="text"
                            value={effectiveDesc}
                            placeholder="Enter description"
                            onChange={(e) =>
                              setItemOverride(item.id, { description: e.target.value }, mumoBase)
                            }
                          />
                        </label>

                        <div className="catalogue-item-meta">
                          <label className="availability-toggle">
                            <input
                              type="checkbox"
                              checked={effectiveAvailable}
                              onChange={(e) =>
                                setItemOverride(
                                  item.id,
                                  { available: e.target.checked },
                                  mumoBase
                                )
                              }
                            />
                            <span>Show on website</span>
                          </label>

                          {(isBeauty || isHospital) && item.durationMinutes && (
                            <span>{item.durationMinutes} min</span>
                          )}
                          {item.stockStatus && (
                            <span className={`stock-status ${item.stockStatus}`}>
                              {item.stockStatus.replace('_', ' ')}
                            </span>
                          )}
                          <span className="mumo-ref-price">
                            Mumo: {formatCurrency(data.branch.currency, mumoBase.price)}
                          </span>
                        </div>
                      </div>
                    </article>
                  );
                })}

                {/* Moving "+" tile — always shifts after the last item so you can add unlimited items */}
                <button
                  type="button"
                  className="add-item-slot-card"
                  onClick={() => handleAddCustomItem(group.id)}
                >
                  <span className="add-item-slot-plus">
                    <Icon name="plus" size={20} />
                  </span>
                  <strong>{addItemLabel}</strong>
                  <small>Add to {group.name}</small>
                </button>
              </div>
            </section>
          );
        })}

        {allGroups.length === 0 && (
          <button
            type="button"
            className="add-item-slot-card"
            onClick={() => handleAddCustomItem()}
          >
            <span className="add-item-slot-plus">
              <Icon name="plus" size={20} />
            </span>
            <strong>{addItemLabel}</strong>
            <small>Create your first item</small>
          </button>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 4. Highlights & Scheduled Publishing Panel
// ---------------------------------------------------------------------------

interface HighlightsPanelProps {
  data: MumoWorkspaceData;
  settings: WebsiteSettings;
  updateSettings: (patch: Partial<WebsiteSettings>) => void;
  publishAt: string;
  scheduledAt: string | null;
  onPublishAtChange: (value: string) => void;
  onSchedulePublish: () => void;
  isPublishing: boolean;
  canPublish: boolean;
}

export function HighlightsPanel({
  data,
  settings,
  updateSettings,
  publishAt,
  scheduledAt,
  onPublishAtChange,
  onSchedulePublish,
  isPublishing,
  canPublish,
}: HighlightsPanelProps) {
  const { businessType } = resolveBusinessDetails(data, settings);
  const isFood = isFoodBusiness(businessType);
  const catalogueNoun = getCatalogueNoun(businessType);
  const featureHeading = isFood
    ? 'Popular dishes & drinks'
    : isHotelBusiness(businessType)
      ? 'Featured rooms & suites'
      : isHospitalBusiness(businessType)
        ? 'Featured clinics & services'
        : 'Customer favourites';

  const minDate = new Date(Date.now() + 5 * 60_000);
  minDate.setMinutes(minDate.getMinutes() - minDate.getTimezoneOffset());
  const minDateIso = minDate.toISOString().slice(0, 16);

  function toggleSelection(field: 'featuredItemIds' | 'featuredPromotionIds', id: string) {
    const current = settings[field];
    updateSettings({
      [field]: current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    });
  }

  const availableItems = resolveCatalogueItems(data, settings).filter((item) => item.available);

  return (
    <div className="panel-section">
      <div className="section-intro">
        <span className="section-number">01</span>
        <div>
          <h3>{featureHeading}</h3>
          <p>Featured items appear first with a House Favourite badge.</p>
        </div>
      </div>

      {availableItems.length > 0 ? (
        <div className="feature-choice-list">
          {availableItems.map((item) => (
            <label key={item.id} className="feature-choice">
              <input
                type="checkbox"
                checked={settings.featuredItemIds.includes(item.id)}
                onChange={() => toggleSelection('featuredItemIds', item.id)}
              />
              <span>
                <strong>{item.name || 'Untitled item'}</strong>
                <small>
                  {item.isCustom ? 'Website item' : item.isTopSeller ? 'POS top seller' : catalogueNoun} ·{' '}
                  {formatCurrency(data.branch.currency, item.price)}
                </small>
              </span>
            </label>
          ))}
        </div>
      ) : (
        <p className="empty-note">Available items will appear here when added.</p>
      )}

      <div className="section-divider" />

      <div className="section-intro">
        <span className="section-number">02</span>
        <div>
          <h3>POS promotions</h3>
          <p>Active offers from Mumo appear on your website when ticked here.</p>
        </div>
      </div>

      {data.promotions.length > 0 ? (
        <div className="feature-choice-list">
          {data.promotions.map((promo) => (
            <label key={promo.id} className="feature-choice">
              <input
                type="checkbox"
                checked={settings.featuredPromotionIds.includes(promo.id)}
                disabled={!promo.isActive}
                onChange={() => toggleSelection('featuredPromotionIds', promo.id)}
              />
              <span>
                <strong>{promo.name}</strong>
                <small>
                  {promo.offerText} ·{' '}
                  {formatPromoDates(promo.startsAt, promo.endsAt, data.branch.timezone)}
                  {!promo.isActive ? ' · Inactive in Mumo' : ''}
                </small>
              </span>
            </label>
          ))}
        </div>
      ) : (
        <p className="empty-note">No promotions are active in Mumo for this branch yet.</p>
      )}

      <div className="section-divider" />

      <div className="section-intro">
        <span className="section-number">03</span>
        <div>
          <h3>Publishing calendar</h3>
          <p>Schedule an upcoming launch. Your current live site stays online until then.</p>
        </div>
      </div>

      {scheduledAt && (
        <p className="scheduled-status">
          Scheduled to publish on {new Date(scheduledAt).toLocaleString()}.
        </p>
      )}

      <label className="field">
        <span>Publish date and time</span>
        <input
          type="datetime-local"
          min={minDateIso}
          value={publishAt}
          onChange={(e) => onPublishAtChange(e.target.value)}
        />
      </label>

      <button
        type="button"
        className="button button-primary schedule-publish-button"
        disabled={!publishAt || !canPublish || isPublishing}
        onClick={onSchedulePublish}
      >
        {isPublishing ? 'Scheduling...' : 'Schedule website'}
      </button>
    </div>
  );
}