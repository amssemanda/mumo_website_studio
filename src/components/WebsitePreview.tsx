import { useEffect, useRef, useState } from 'react';
import {
  BUSINESS_TYPE_LABELS,
  getCatalogueNoun,
  isBeautyBusiness,
  isFoodBusiness,
  isHospitalBusiness,
  isHotelBusiness,
  isRetailBusiness,
} from '../data/presets';
import {
  formatCurrency,
  formatPromoDates,
  resolveBusinessDetails,
  resolveCatalogueGroups,
  resolveCatalogueItems,
  resolveHours,
} from '../lib/website';
import type { FontChoice, MumoWorkspaceData, WebsiteSettings } from '../types';
import { Icon } from './Icons';

interface WebsitePreviewProps {
  data: MumoWorkspaceData;
  settings: WebsiteSettings;
  activeCategory: string;
  onCategory: (categoryId: string) => void;
  previewScale?: number;
  onFrameResize?: (height: number) => void;
}

const FONT_STACKS: Record<FontChoice, string> = {
  'DM Sans': "'DM Sans', 'Segoe UI', sans-serif",
  Lora: "'Lora', Georgia, serif",
  'Playfair Display': "'Playfair Display', Georgia, serif",
  Manrope: "'Manrope', 'Segoe UI', sans-serif",
};

interface ItemImageGalleryProps {
  images: string[];
  alt: string;
  brokenUrls: Record<string, true>;
  onBroken: (url: string) => void;
  fallbackIcon: 'bowl' | 'cup' | 'heart' | 'store' | 'sparkle';
  fallbackTag: string;
  toneClass: string;
  badgeText?: string | null;
}

function ItemImageGallery({
  images,
  alt,
  brokenUrls,
  onBroken,
  fallbackIcon,
  fallbackTag,
  toneClass,
  badgeText,
}: ItemImageGalleryProps) {
  const [index, setIndex] = useState(0);
  const validImages = images.filter((url) => Boolean(url && !brokenUrls[url]));
  const safeIndex = validImages.length > 0 ? index % validImages.length : 0;
  const activeUrl = validImages[safeIndex];

  return (
    <div className={`site-product-image ${toneClass}`}>
      {activeUrl ? (
        <>
          <img
            src={activeUrl}
            alt={alt}
            loading="lazy"
            onError={() => onBroken(activeUrl)}
          />
          {validImages.length > 1 && (
            <>
              <button
                type="button"
                className="gallery-nav-btn gallery-prev"
                aria-label="Previous photo"
                onClick={(e) => {
                  e.stopPropagation();
                  setIndex((prev) => (prev - 1 + validImages.length) % validImages.length);
                }}
              >
                ‹
              </button>
              <button
                type="button"
                className="gallery-nav-btn gallery-next"
                aria-label="Next photo"
                onClick={(e) => {
                  e.stopPropagation();
                  setIndex((prev) => (prev + 1) % validImages.length);
                }}
              >
                ›
              </button>
              <div className="gallery-dots" aria-hidden="true">
                {validImages.map((_, i) => (
                  <span key={i} className={i === safeIndex ? 'active' : ''} />
                ))}
              </div>
            </>
          )}
        </>
      ) : (
        <div className="product-editorial-fallback">
          <span className="fallback-group-tag">{fallbackTag}</span>
          <div className="product-art-mark">
            <Icon name={fallbackIcon} size={28} />
          </div>
        </div>
      )}

      {badgeText && <span className="product-badge">{badgeText}</span>}
    </div>
  );
}

export function WebsitePreview({
  data,
  settings,
  activeCategory,
  onCategory,
  previewScale,
  onFrameResize,
}: WebsitePreviewProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [brokenUrls, setBrokenUrls] = useState<Record<string, true>>({});
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const el = frameRef.current;
    if (!el || !onFrameResize) return;
    const observer = new ResizeObserver(() => onFrameResize(el.offsetHeight));
    observer.observe(el);
    onFrameResize(el.offsetHeight);
    return () => observer.disconnect();
  }, [onFrameResize]);

  const info = resolveBusinessDetails(data, settings);
  const businessType = info.businessType;
  const isFood = isFoodBusiness(businessType);
  const isBeauty = isBeautyBusiness(businessType);
  const isHotel = isHotelBusiness(businessType);
  const isHospital = isHospitalBusiness(businessType);
  const isRetail = isRetailBusiness(businessType);

  const catalogueNoun = getCatalogueNoun(businessType);
  const hours = resolveHours(data, settings);
  const groups = resolveCatalogueGroups(data, settings);
  const items = resolveCatalogueItems(data, settings).filter((item) => item.available);

  const templateKey = isFood
    ? 'food'
    : isBeauty
      ? 'beauty'
      : isHotel
        ? 'hotel'
        : isHospital
          ? 'hospital'
          : 'retail';

  const tabs = isFood
    ? [
        { id: 'all', name: 'All Menu', itemTypes: ['dish', 'drink'] },
        { id: 'food', name: 'Food', itemTypes: ['dish'] },
        { id: 'drinks', name: 'Drinks', itemTypes: ['drink'] },
      ].filter((tab) => tab.id === 'all' || items.some((i) => tab.itemTypes.includes(i.itemType)))
    : [
        { id: 'all', name: `All ${catalogueNoun}`, groupId: '' },
        ...groups
          .filter((group) => items.some((item) => item.groupId === group.id))
          .map((group) => ({ id: group.id, name: group.name, groupId: group.id })),
      ];

  const selectedTabId = tabs.some((tab) => tab.id === activeCategory)
    ? activeCategory
    : tabs[0]?.id ?? 'all';

  const filteredItems = items.filter((item) => {
    if (selectedTabId === 'all') return true;
    if (isFood) {
      return item.itemType === (selectedTabId === 'drinks' ? 'drink' : 'dish');
    }
    return item.groupId === selectedTabId;
  });

  const sortedItems = [...filteredItems].sort((a, b) => {
    const aFeatured = settings.featuredItemIds.includes(a.id) ? 1 : 0;
    const bFeatured = settings.featuredItemIds.includes(b.id) ? 1 : 0;
    if (bFeatured !== aFeatured) return bFeatured - aFeatured;
    return Number(b.isTopSeller) - Number(a.isTopSeller);
  });

  const activePromotions = data.promotions.filter((promo) => {
    if (!promo.isActive || !settings.featuredPromotionIds.includes(promo.id)) return false;
    const start = promo.startsAt ? Date.parse(promo.startsAt) : -Infinity;
    const end = promo.endsAt ? Date.parse(promo.endsAt) : Infinity;
    return start <= nowMs && nowMs <= end;
  });

  const hasHeroPhoto = Boolean(settings.heroImageUrl && !brokenUrls[settings.heroImageUrl]);
  const hasLogoPhoto = Boolean(settings.logoUrl && !brokenUrls[settings.logoUrl]);

  const markBroken = (url: string) => {
    setBrokenUrls((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
  };

  const themeVars = {
    '--site-primary': settings.primaryColor,
    '--site-accent': settings.accentColor,
    '--site-bg': settings.backgroundColor,
    '--site-text': settings.textColor,
    '--site-font': FONT_STACKS[settings.fontFamily],
    transform: previewScale === undefined ? undefined : `scale(${previewScale})`,
    transformOrigin: previewScale === undefined ? undefined : 'top left',
  } as React.CSSProperties;

  const overlineCopy = isFood
    ? 'CRAFTED FRESH DAILY'
    : isBeauty
      ? 'CAREFULLY CURATED TREATMENTS'
      : isHotel
        ? 'STAYS & ACCOMMODATION'
        : isHospital
          ? 'CLINICAL CARE & SPECIALISTS'
          : 'CURATED STORE SELECTION';

  const sectionTitle = isFood
    ? 'Explore our menu'
    : isBeauty
      ? 'Signature services'
      : isHotel
        ? 'Rooms & suites'
        : isHospital
          ? 'Medical departments & services'
          : 'Featured products';

  const ctaLabel = isFood
    ? 'View menu'
    : isBeauty
      ? 'Explore services'
      : isHotel
        ? 'Explore rooms'
        : isHospital
          ? 'View departments'
          : 'Shop catalogue';

  const itemActionLabel = isBeauty
    ? 'Book treatment'
    : isHotel
      ? 'Reserve room'
      : isHospital
        ? 'Book visit'
        : isRetail
          ? 'Order on WhatsApp'
          : null;

  const telHref = info.phone ? `tel:${info.phone.replace(/[^\d+]/g, '')}` : null;

  function buildItemWhatsappHref(itemName: string): string | null {
    if (!info.whatsappHref) return null;
    const sep = info.whatsappHref.includes('?') ? '&' : '?';
    const text = encodeURIComponent(
      `Hello ${info.businessName}, I would like to enquire about: ${itemName}`
    );
    return `${info.whatsappHref}${sep}text=${text}`;
  }

  return (
    <div
      ref={frameRef}
      className={`website-frame template-${templateKey}`}
      style={themeVars}
    >
      {/* Top Navigation */}
      <header className="site-header">
        <a className="site-brand" href="#site-home">
          {hasLogoPhoto ? (
            <img
              src={settings.logoUrl}
              alt={`${info.businessName} logo`}
              onError={() => markBroken(settings.logoUrl)}
            />
          ) : (
            <span className="site-brand-mark">
              {info.businessName.slice(0, 1).toUpperCase() || 'M'}
            </span>
          )}
          <span className="site-brand-copy">
            <strong>{info.businessName}</strong>
            <small>{info.branchName}</small>
          </span>
        </a>

        <nav className="site-nav" aria-label="Website navigation">
          {items.length > 0 && <a href="#site-catalogue">{catalogueNoun}</a>}
          {settings.about && <a href="#site-story">About</a>}
          {(info.address || info.phone || info.email || hours.length > 0) && (
            <a href="#site-contact">Visit &amp; Hours</a>
          )}
        </nav>

        <div className="site-header-actions">
          {telHref && (
            <a className="site-call-pill" href={telHref}>
              <Icon name="phone" size={13} />
              <span>{isHospital ? 'Reception' : 'Call'}</span>
            </a>
          )}
          {info.whatsappHref && (
            <a
              className="site-book-button"
              href={info.whatsappHref}
              target="_blank"
              rel="noreferrer"
            >
              <span>{isHotel ? 'Book Stay' : isHospital ? 'Book Visit' : 'WhatsApp'}</span>
              <Icon name="arrow" size={13} />
            </a>
          )}
        </div>
      </header>

      {/* Hero Section — Layout adapts distinctly per business type */}
      <div id="site-home">
        {isHospital ? (
          /* HOSPITAL TEMPLATE: Clean clinical split header */
          <section className="site-hero hospital-hero">
            <div className="hero-copy">
              <span className="site-kicker hospital-kicker">
                <span className="site-kicker-dot" />
                {info.branchName} · {BUSINESS_TYPE_LABELS[businessType]}
              </span>

              <h1>{settings.tagline || info.businessName}</h1>

              <p className="hero-subcopy">
                {settings.about ||
                  `${info.businessName} — Trusted outpatient & specialist care in ${info.branchName}`}
              </p>

              <div className="hero-cta-row">
                {telHref && (
                  <a href={telHref} className="hero-primary-cta">
                    <Icon name="phone" size={15} />
                    <span>Call Reception · {info.phone}</span>
                  </a>
                )}
                {info.whatsappHref && (
                  <a
                    href={info.whatsappHref}
                    target="_blank"
                    rel="noreferrer"
                    className="hero-secondary-cta hospital-secondary"
                  >
                    <span>Book Appointment</span>
                  </a>
                )}
                {items.length > 0 && (
                  <a href="#site-catalogue" className="hero-secondary-cta hospital-secondary">
                    <span>{ctaLabel}</span>
                  </a>
                )}
              </div>
            </div>

            <div className="hospital-hero-media">
              {hasHeroPhoto ? (
                <img
                  src={settings.heroImageUrl}
                  alt={info.businessName}
                  onError={() => markBroken(settings.heroImageUrl)}
                />
              ) : (
                <div className="hospital-trust-card">
                  <span className="hospital-cross-badge">+</span>
                  <strong>Patient Care &amp; Diagnostics</strong>
                  <small>Walk-ins &amp; scheduled consultations welcome</small>
                </div>
              )}
            </div>
          </section>
        ) : isBeauty ? (
          /* SALON / BEAUTY TEMPLATE: Soft split editorial showcase */
          <section className="site-hero beauty-hero">
            <div className="hero-copy">
              <span className="site-kicker beauty-kicker">
                <span className="site-kicker-dot" />
                {info.branchName} · {BUSINESS_TYPE_LABELS[businessType]}
              </span>

              <h1>{settings.tagline || info.businessName}</h1>

              <p className="hero-subcopy">
                {settings.about || `${info.businessName} — ${info.address || info.branchName}`}
              </p>

              <div className="hero-cta-row">
                {info.whatsappHref && (
                  <a
                    href={info.whatsappHref}
                    target="_blank"
                    rel="noreferrer"
                    className="hero-primary-cta"
                  >
                    <span>Book via WhatsApp</span>
                    <Icon name="arrow" size={15} />
                  </a>
                )}
                {items.length > 0 && (
                  <a href="#site-catalogue" className="hero-secondary-cta beauty-secondary">
                    <span>{ctaLabel}</span>
                  </a>
                )}
              </div>
            </div>

            <div className="beauty-hero-frame">
              {hasHeroPhoto ? (
                <img
                  src={settings.heroImageUrl}
                  alt={info.businessName}
                  onError={() => markBroken(settings.heroImageUrl)}
                />
              ) : (
                <div className="hero-editorial-badge" aria-hidden="true">
                  <div className="hero-monogram">
                    <Icon name="heart" size={42} />
                  </div>
                  <span>{info.businessName}</span>
                </div>
              )}
            </div>
          </section>
        ) : (
          /* RESTAURANT, HOTEL & RETAIL HERO (styled distinctly via template-* CSS classes) */
          <section
            className={`site-hero ${hasHeroPhoto ? 'has-hero-image' : 'no-hero-image'}`}
            style={
              hasHeroPhoto
                ? {
                    backgroundImage: `linear-gradient(100deg, rgba(14, 18, 16, 0.84) 0%, rgba(14, 18, 16, 0.56) 52%, rgba(14, 18, 16, 0.22) 100%), url("${settings.heroImageUrl}")`,
                  }
                : undefined
            }
          >
            {hasHeroPhoto && (
              <img
                className="sr-only-img-probe"
                src={settings.heroImageUrl}
                alt=""
                onError={() => markBroken(settings.heroImageUrl)}
              />
            )}

            <div className="hero-copy">
              <span className="site-kicker">
                <span className="site-kicker-dot" />
                {info.branchName} · {BUSINESS_TYPE_LABELS[businessType]}
              </span>

              <h1>{settings.tagline || info.businessName}</h1>

              <p className="hero-subcopy">
                {settings.about ||
                  `${info.businessName} — ${info.address || info.branchName}`}
              </p>

              <div className="hero-cta-row">
                {items.length > 0 && (
                  <a href="#site-catalogue" className="hero-primary-cta">
                    <span>{ctaLabel}</span>
                    <Icon name="arrow" size={15} />
                  </a>
                )}
                {info.directionsHref && (
                  <a
                    href={info.directionsHref}
                    target="_blank"
                    rel="noreferrer"
                    className="hero-secondary-cta"
                  >
                    <Icon name="map" size={15} />
                    <span>Directions</span>
                  </a>
                )}
                {info.whatsappHref && (
                  <a
                    href={info.whatsappHref}
                    target="_blank"
                    rel="noreferrer"
                    className="hero-secondary-cta"
                  >
                    <span>{isHotel ? 'Reserve on WhatsApp' : 'Message on WhatsApp'}</span>
                  </a>
                )}
              </div>
            </div>

            {!hasHeroPhoto && (
              <div className="hero-editorial-badge" aria-hidden="true">
                <div className="hero-monogram">
                  <Icon name={isFood ? 'bowl' : isHotel ? 'sparkle' : 'store'} size={42} />
                </div>
                <span>{info.businessName}</span>
              </div>
            )}
          </section>
        )}

        {/* Quick Contact Action Bar */}
        {(telHref || info.whatsappHref || info.directionsHref) && (
          <div className="site-quick-actions" aria-label="Quick contact actions">
            {telHref && (
              <a href={telHref} className="quick-action-chip">
                <Icon name="phone" size={15} />
                <span>Call {info.phone}</span>
              </a>
            )}
            {info.whatsappHref && (
              <a
                href={info.whatsappHref}
                target="_blank"
                rel="noreferrer"
                className="quick-action-chip"
              >
                <Icon name="sparkle" size={15} />
                <span>
                  {isHotel
                    ? 'Reservations WhatsApp'
                    : isHospital
                      ? 'Patient WhatsApp Desk'
                      : 'Chat on WhatsApp'}
                </span>
              </a>
            )}
            {info.directionsHref && (
              <a
                href={info.directionsHref}
                target="_blank"
                rel="noreferrer"
                className="quick-action-chip"
              >
                <Icon name="pin" size={15} />
                <span>Get Directions</span>
              </a>
            )}
          </div>
        )}

        {/* Active Promotions */}
        {activePromotions.length > 0 && (
          <section className="site-promotions" aria-label="Special offers">
            {activePromotions.map((promo) => (
              <article key={promo.id} className="site-promotion-card">
                <div className="promotion-copy">
                  <span className="promotion-label">
                    {isHotel
                      ? 'Stay Package'
                      : isHospital
                        ? 'Health Campaign'
                        : 'Special Offer'}
                  </span>
                  <h3>{promo.name}</h3>
                  {promo.description && <p>{promo.description}</p>}
                </div>
                <div className="promotion-offer-pill">
                  <strong>{promo.offerText}</strong>
                  <span>{formatPromoDates(promo.startsAt, promo.endsAt, data.branch.timezone)}</span>
                </div>
              </article>
            ))}
          </section>
        )}

        {/* Catalogue Grid — Distinct card layout per business type */}
        {items.length > 0 && (
          <section className="site-menu-section" id="site-catalogue">
            <div className="site-section-heading">
              <div>
                <span className="site-overline">{overlineCopy}</span>
                <h3>{sectionTitle}</h3>
              </div>
              <span className="site-count-pill">
                {sortedItems.length} {sortedItems.length === 1 ? 'item' : 'items'}
              </span>
            </div>

            {tabs.length > 1 && (
              <div className="site-category-row" role="tablist" aria-label={catalogueNoun}>
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selectedTabId === tab.id}
                    className={selectedTabId === tab.id ? 'active' : ''}
                    onClick={() => onCategory(tab.id)}
                  >
                    {tab.name}
                  </button>
                ))}
              </div>
            )}

            <div className={`site-product-grid grid-${templateKey}`}>
              {sortedItems.map((item, idx) => {
                const groupName = groups.find((g) => g.id === item.groupId)?.name;
                const isFeatured = settings.featuredItemIds.includes(item.id);
                const badgeText =
                  isFeatured || item.isTopSeller
                    ? isHotel
                      ? 'Top Suite'
                      : isHospital
                        ? 'Popular Clinic'
                        : isRetail
                          ? 'Best Seller'
                          : 'House Favourite'
                    : null;

                const fallbackIcon = isFood
                  ? item.itemType === 'drink'
                    ? 'cup'
                    : 'bowl'
                  : isBeauty
                    ? 'heart'
                    : isHotel || isHospital
                      ? 'sparkle'
                      : 'store';

                const itemWhatsapp = buildItemWhatsappHref(item.name || 'Item');

                return (
                  <article key={item.id} className={`site-product-card card-${templateKey}`}>
                    <ItemImageGallery
                      images={item.images}
                      alt={item.name}
                      brokenUrls={brokenUrls}
                      onBroken={markBroken}
                      fallbackIcon={fallbackIcon}
                      fallbackTag={groupName || catalogueNoun}
                      toneClass={`product-tone-${idx % 3}`}
                      badgeText={badgeText}
                    />

                    <div className="site-product-info">
                      <div className="product-card-kickers">
                        <span>{groupName || catalogueNoun}</span>
                        {(isBeauty || isHospital) && item.durationMinutes && (
                          <span className="duration-tag">{item.durationMinutes} min</span>
                        )}
                      </div>

                      <div className="product-name-price">
                        <h4>{item.name || 'Untitled'}</h4>
                        {settings.showPrices && (
                          <strong>
                            {formatCurrency(data.branch.currency, item.price)}
                            {item.unitLabel ? (
                              <small className="price-unit"> {item.unitLabel}</small>
                            ) : null}
                          </strong>
                        )}
                      </div>

                      {item.description && <p>{item.description}</p>}

                      {isHotel && item.amenities && item.amenities.length > 0 && (
                        <div className="amenities-row">
                          {item.amenities.map((amenity) => (
                            <span key={amenity} className="amenity-pill">
                              {amenity}
                            </span>
                          ))}
                        </div>
                      )}

                      {isRetail && item.stockStatus && (
                        <span className={`site-item-detail stock-${item.stockStatus}`}>
                          {item.stockStatus === 'in_stock'
                            ? 'In stock'
                            : item.stockStatus === 'low_stock'
                              ? 'Low stock'
                              : 'Out of stock'}
                        </span>
                      )}

                      {itemActionLabel && itemWhatsapp && (
                        <a
                          href={itemWhatsapp}
                          target="_blank"
                          rel="noreferrer"
                          className="card-action-link"
                        >
                          <span>{itemActionLabel}</span>
                          <Icon name="arrow" size={13} />
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* About Story Section */}
        {settings.about && (
          <section className="site-story-section" id="site-story">
            <div className="site-story-inner">
              <span className="site-overline">
                {isHospital ? 'ABOUT OUR CARE' : 'OUR STORY'} · {info.businessName.toUpperCase()}
              </span>
              <h3>Made for {info.branchName}</h3>
              <p>{settings.about}</p>
            </div>
          </section>
        )}

        {/* Hours, Address & Direct Contact Strip */}
        {(hours.length > 0 || info.address || info.phone || info.email) && (
          <section className="site-info-strip" id="site-contact">
            {hours.length > 0 && (
              <div className="site-info-item hours-info">
                <span className="site-info-icon">
                  <Icon name="clock" size={18} />
                </span>
                <div>
                  <span>
                    {isHotel
                      ? 'RECEPTION & CHECK-IN'
                      : isHospital
                        ? 'CLINIC & EMERGENCY HOURS'
                        : 'OPENING HOURS'}{' '}
                    · {data.branch.timezone}
                  </span>
                  <div className="site-hours-list">
                    {hours.map((h) => (
                      <div key={h.dayOfWeek} className="site-hour-line">
                        <span>{h.day.slice(0, 3)}</span>
                        <strong>{h.isOpen ? `${h.open} – ${h.close}` : 'Closed'}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {info.address && (
              <div className="site-info-item">
                <span className="site-info-icon">
                  <Icon name="pin" size={18} />
                </span>
                <div>
                  <span>VISIT US</span>
                  <strong>{info.address}</strong>
                  {info.directionsHref && (
                    <a
                      href={info.directionsHref}
                      target="_blank"
                      rel="noreferrer"
                      className="info-inline-link"
                    >
                      Open in Google Maps →
                    </a>
                  )}
                </div>
              </div>
            )}

            {(info.phone || info.email || info.whatsappHref) && (
              <div className="site-info-item">
                <span className="site-info-icon">
                  <Icon name="phone" size={18} />
                </span>
                <div>
                  <span>GET IN TOUCH</span>
                  {telHref && <a href={telHref}>{info.phone}</a>}
                  {info.email && <a href={`mailto:${info.email}`}>{info.email}</a>}
                  {info.whatsappHref && (
                    <a href={info.whatsappHref} target="_blank" rel="noreferrer">
                      WhatsApp us directly →
                    </a>
                  )}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Footer */}
        <footer className="site-footer" id="site-footer">
          <div className="footer-brand">
            <span className="site-brand-mark">
              {info.businessName.slice(0, 1).toUpperCase() || 'M'}
            </span>
            <div>
              <strong>{info.businessName}</strong>
              <span>{info.branchName}</span>
            </div>
          </div>

          <div className="site-footer-links">
            {info.whatsappHref && (
              <a
                className="whatsapp-label"
                href={info.whatsappHref}
                target="_blank"
                rel="noreferrer"
              >
                WhatsApp
              </a>
            )}
            {info.socials.map((social) => (
              <a key={social.key} href={social.url} target="_blank" rel="noreferrer">
                {social.label}
              </a>
            ))}
          </div>
        </footer>
      </div>
    </div>
  );
}