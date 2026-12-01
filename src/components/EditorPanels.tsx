import type { ChangeEvent } from 'react';
import {
  BUSINESS_TYPE_LABELS,
  FONT_OPTIONS,
  SOCIAL_PLATFORMS,
  STYLE_PRESETS,
  getCatalogueNoun,
  getTemplateSubtitle,
  isBeautyBusiness,
  isFoodBusiness,
} from '../data/presets';
import { slugify } from '../data/demoWebsite';
import { formatCurrency, formatPromoDates } from '../lib/website';
import type {
  FontChoice,
  HoursOverride,
  ItemOverride,
  MumoWorkspaceData,
  WebsiteSettings,
} from '../types';
import { Icon } from './Icons';

interface OverrideInputProps {
  label: string;
  source: string;
  value: string;
  onChange: (value: string) => void;
  type?: 'text' | 'tel' | 'email' | 'url';
  placeholder?: string;
}

function OverrideInput({
  label,
  source,
  value,
  onChange,
  type = 'text',
  placeholder,
}: OverrideInputProps) {
  const isOverridden = Boolean(value);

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
          value={value || source}
          placeholder={source || placeholder || 'Not set in Mumo'}
          onChange={(e) => onChange(e.target.value)}
        />
      </label>
      {isOverridden && (
        <button type="button" className="text-button" onClick={() => onChange('')}>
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
  function setBusinessOverride(
    key: keyof WebsiteSettings['businessOverrides'],
    nextValue: string,
    mumoValue: string
  ) {
    updateSettings({
      businessOverrides: {
        ...settings.businessOverrides,
        [key]: nextValue === mumoValue ? '' : nextValue,
      },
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
          onChange={(val) =>
            setBusinessOverride('businessName', val, data.organisation.businessName)
          }
        />
        <ReadOnlyField
          label="Business type"
          value={BUSINESS_TYPE_LABELS[data.organisation.businessType]}
        />
        <OverrideInput
          label="Branch"
          source={data.branch.branchName}
          value={settings.businessOverrides.branchName}
          onChange={(val) => setBusinessOverride('branchName', val, data.branch.branchName)}
        />
        <OverrideInput
          label="Address"
          source={data.branch.address}
          value={settings.businessOverrides.address}
          onChange={(val) => setBusinessOverride('address', val, data.branch.address)}
        />
        <OverrideInput
          label="Phone"
          type="tel"
          source={data.branch.phone}
          value={settings.businessOverrides.phone}
          onChange={(val) => setBusinessOverride('phone', val, data.branch.phone)}
        />
        <OverrideInput
          label="Email"
          type="email"
          source={data.branch.email}
          value={settings.businessOverrides.email}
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
          <p>Synced from Mumo. Customise any day for the website or restore Mumo hours.</p>
        </div>
      </div>

      {data.hours.length > 0 ? (
        <div className="hours-list">
          {data.hours.map((hour) => {
            const override = settings.hoursOverrides[hour.dayOfWeek];
            const isOpen = override?.isOpen ?? hour.isOpen;
            const open = override?.open ?? hour.open;
            const close = override?.close ?? hour.close;
            const isOverridden =
              override !== undefined &&
              (isOpen !== hour.isOpen || open !== hour.open || close !== hour.close);

            return (
              <div key={hour.dayOfWeek} className="hours-row">
                <div className="hours-row-left">
                  <label className="day-toggle">
                    <input
                      type="checkbox"
                      checked={isOpen}
                      onChange={(e) =>
                        updateDayHour(hour.dayOfWeek, { isOpen: e.target.checked }, hour)
                      }
                    />
                    <span>{hour.day}</span>
                  </label>
                  {isOverridden && (
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => resetDayHour(hour.dayOfWeek)}
                    >
                      Use Mumo ({hour.isOpen ? `${hour.open}–${hour.close}` : 'Closed'})
                    </button>
                  )}
                </div>

                {isOpen ? (
                  <div className="time-range">
                    <input
                      type="time"
                      aria-label={`${hour.day} opening time`}
                      value={open}
                      onChange={(e) =>
                        updateDayHour(hour.dayOfWeek, { open: e.target.value }, hour)
                      }
                    />
                    <span>to</span>
                    <input
                      type="time"
                      aria-label={`${hour.day} closing time`}
                      value={close}
                      onChange={(e) =>
                        updateDayHour(hour.dayOfWeek, { close: e.target.value }, hour)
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
      ) : (
        <p className="empty-note">Opening hours have not been added in Mumo yet.</p>
      )}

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
// 2. Brand & Design Panel (One-Tap Presets, Colours, Photos, Links)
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

  return (
    <div className="panel-section">
      <div className="section-intro">
        <span className="section-number">01</span>
        <div>
          <h3>Website identity &amp; copy</h3>
          <p>
            Template selected automatically for{' '}
            {BUSINESS_TYPE_LABELS[data.organisation.businessType].toLowerCase()}.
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
        <span className="section-number">02</span>
        <div>
          <h3>One-tap style presets</h3>
          <p>Switch colour palette and typography instantly, or fine-tune below.</p>
        </div>
      </div>

      <div className="preset-grid">
        {STYLE_PRESETS.map((preset) => {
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
        <span className="section-number">03</span>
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
        <span className="section-number">04</span>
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
          value={settings.whatsapp}
          placeholder="+256 700 000 000"
          onChange={(val) => updateSettings({ whatsapp: val === data.branch.phone ? '' : val })}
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
          return (
            <OverrideInput
              key={key}
              label={label}
              type="url"
              source={source}
              value={settings.socialOverrides[key]}
              placeholder={placeholder}
              onChange={(val) => {
                updateSettings({
                  socialOverrides: {
                    ...settings.socialOverrides,
                    [key]: val === source ? '' : val,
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
// 3. Catalogue / Menu / Services Panel (Website-Only Overrides for Every Item)
// ---------------------------------------------------------------------------

interface CataloguePanelProps {
  data: MumoWorkspaceData;
  settings: WebsiteSettings;
  updateSettings: (patch: Partial<WebsiteSettings>) => void;
  onImageUpload: (slot: string, event: ChangeEvent<HTMLInputElement>) => void;
}

export function CataloguePanel({
  data,
  settings,
  updateSettings,
  onImageUpload,
}: CataloguePanelProps) {
  const isBeauty = isBeautyBusiness(data.organisation.businessType);
  const catalogueNoun = getCatalogueNoun(data.organisation.businessType);

  function setItemOverride(
    itemId: string,
    patch: ItemOverride,
    mumoItem: { name: string; description: string; price: number; available: boolean }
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
    };

    const matchesMumo =
      merged.name === mumoItem.name &&
      merged.description === mumoItem.description &&
      merged.price === mumoItem.price &&
      merged.available === mumoItem.available;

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

  return (
    <div className="panel-section">
      <div className="section-intro">
        <span className="section-number">01</span>
        <div>
          <h3>{catalogueNoun} from Mumo</h3>
          <p>{getTemplateSubtitle(data.organisation.businessType)}</p>
        </div>
      </div>

      <div className="sync-status-note">
        <Icon name="check" size={15} />
        <span>
          Items sync from Mumo POS. Edit names, descriptions, prices or photos here for your
          website only.
        </span>
      </div>

      {data.groups.length === 0 ? (
        <p className="empty-note">
          No {catalogueNoun.toLowerCase()} categories are available in Mumo yet.
        </p>
      ) : (
        <div className="catalogue-editor-list">
          {data.groups.map((group) => {
            const groupItems = data.items.filter((item) => item.groupId === group.id);
            return (
              <section key={group.id} className="catalogue-group">
                <h4>{group.name}</h4>
                {groupItems.length === 0 ? (
                  <p className="empty-note">No items in this category.</p>
                ) : (
                  groupItems.map((item) => {
                    const override = settings.itemOverrides[item.id];
                    const effectiveName = override?.name ?? item.name;
                    const effectiveDesc = override?.description ?? item.description;
                    const effectivePrice = override?.price ?? item.price;
                    const effectiveAvailable = override?.available ?? item.available;
                    const isOverridden =
                      override !== undefined &&
                      (effectiveName !== item.name ||
                        effectiveDesc !== item.description ||
                        effectivePrice !== item.price ||
                        effectiveAvailable !== item.available);

                    const itemImg = settings.itemImages[item.id] ?? '';

                    return (
                      <article key={item.id} className="catalogue-editor-item">
                        <ImageUploader
                          label="photo"
                          imageUrl={itemImg}
                          onChange={(e) => onImageUpload(`item:${item.id}`, e)}
                          onClear={() => {
                            const nextImages = { ...settings.itemImages };
                            delete nextImages[item.id];
                            updateSettings({ itemImages: nextImages });
                          }}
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
                                onChange={(e) =>
                                  setItemOverride(item.id, { name: e.target.value }, item)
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
                                    item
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
                              onChange={(e) =>
                                setItemOverride(item.id, { description: e.target.value }, item)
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
                                    item
                                  )
                                }
                              />
                              <span>Show on website</span>
                            </label>

                            {isBeauty && item.durationMinutes && (
                              <span>{item.durationMinutes} min</span>
                            )}
                            {item.stockStatus && (
                              <span className={`stock-status ${item.stockStatus}`}>
                                {item.stockStatus.replace('_', ' ')}
                              </span>
                            )}
                            <span className="mumo-ref-price">
                              Mumo: {formatCurrency(data.branch.currency, item.price)}
                            </span>
                          </div>
                        </div>
                      </article>
                    );
                  })
                )}
              </section>
            );
          })}
        </div>
      )}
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
  const isFood = isFoodBusiness(data.organisation.businessType);
  const catalogueNoun = getCatalogueNoun(data.organisation.businessType);
  const featureHeading = isFood ? 'Popular dishes & drinks' : 'Customer favourites';

  const minDate = new Date(Date.now() + 5 * 60_000);
  minDate.setMinutes(minDate.getMinutes() - minDate.getTimezoneOffset());
  const minDateIso = minDate.toISOString().slice(0, 16);

  function toggleSelection(field: 'featuredItemIds' | 'featuredPromotionIds', id: string) {
    const current = settings[field];
    updateSettings({
      [field]: current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    });
  }

  const availableItems = data.items.filter((item) => {
    const override = settings.itemOverrides[item.id];
    return override?.available ?? item.available;
  });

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
          {availableItems.map((item) => {
            const override = settings.itemOverrides[item.id];
            const displayName = override?.name || item.name;
            const displayPrice = override?.price ?? item.price;

            return (
              <label key={item.id} className="feature-choice">
                <input
                  type="checkbox"
                  checked={settings.featuredItemIds.includes(item.id)}
                  onChange={() => toggleSelection('featuredItemIds', item.id)}
                />
                <span>
                  <strong>{displayName}</strong>
                  <small>
                    {item.isTopSeller ? 'POS top seller' : catalogueNoun} ·{' '}
                    {formatCurrency(data.branch.currency, displayPrice)}
                  </small>
                </span>
              </label>
            );
          })}
        </div>
      ) : (
        <p className="empty-note">Available items will appear here when added in Mumo.</p>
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