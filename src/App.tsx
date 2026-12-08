import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  BusinessPanel,
  CataloguePanel,
  DesignPanel,
  HighlightsPanel,
} from './components/EditorPanels';
import { Icon } from './components/Icons';
import { PublicSite } from './components/PublicSite';
import { WebsitePreview } from './components/WebsitePreview';
import { DEMO_PROFILES, type DemoProfileKey } from './data/demoData';
import { createInitialWebsiteSettings } from './data/demoWebsite';
import {
  BUSINESS_TYPE_LABELS,
  WEBSITE_TEMPLATES,
  getBusinessCategory,
  getCatalogueNoun,
  getTemplateSubtitle,
} from './data/presets';
import { getDefaultPreset } from './lib/presets';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import {
  ensureMumoWorkspaceProvisioned,
  fetchMumoEditorData,
  loadDemoWorkspace,
  loadPublicationStatus,
  loadWebsiteDraft,
  publishDemoWebsite,
  publishWebsiteSnapshot,
  resolveBusinessDetails,
  saveDemoDraft,
  saveWebsiteDraft,
  validateImageFile,
} from './lib/website';
import type { BusinessCategory, MumoWorkspaceData, WebsiteSettings } from './types';
import './App.css';

type EditorTab = 'design' | 'business' | 'catalogue' | 'highlights';

function getPublicSlugFromPath(): string | null {
  const hashMatch = window.location.hash.match(/^#\/s\/([^/]+)\/?$/);
  const pathMatch = window.location.pathname.match(/\/s\/([^/]+)\/?$/);
  const match = hashMatch ?? pathMatch;
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return '';
  }
}

function MumoBrandWordmark() {
  return (
    <div className="mumo-brand-lockup">
      <span className="mumo-wordmark">
        mum
        <span className="mumo-o-ring" aria-hidden="true">
          o
        </span>
      </span>
      <span className="mumo-pos-tag">POS</span>
    </div>
  );
}

export function App() {
  const publicSlug = getPublicSlugFromPath();
  if (publicSlug !== null) {
    return <PublicSite siteSlug={publicSlug} />;
  }

  return <WebsiteStudio />;
}

function WebsiteStudio() {
  const isDemoMode = !isSupabaseConfigured;

  // Auth state (used only when Supabase is configured)
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(isDemoMode);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [isSigningIn, setIsSigningIn] = useState(false);

  // Workspace & draft state
  const [demoProfile, setDemoProfile] = useState<DemoProfileKey>('restaurant');
  const [mumoData, setMumoData] = useState<MumoWorkspaceData>(() =>
    isDemoMode ? loadDemoWorkspace('restaurant').mumoData : DEMO_PROFILES.restaurant
  );
  const [settings, setSettings] = useState<WebsiteSettings>(() =>
    isDemoMode
      ? loadDemoWorkspace('restaurant').settings
      : createInitialWebsiteSettings(DEMO_PROFILES.restaurant, { withDemoMedia: false })
  );
  const [savedSettings, setSavedSettings] = useState<WebsiteSettings>(() =>
    isDemoMode
      ? loadDemoWorkspace('restaurant').settings
      : createInitialWebsiteSettings(DEMO_PROFILES.restaurant, { withDemoMedia: false })
  );
  const [siteExists, setSiteExists] = useState(() =>
    isDemoMode ? loadDemoWorkspace('restaurant').exists : false
  );
  const [savedExists, setSavedExists] = useState(() =>
    isDemoMode ? loadDemoWorkspace('restaurant').exists : false
  );
  const [selectedStartTemplate, setSelectedStartTemplate] = useState<BusinessCategory>('food');
  const [isDirty, setIsDirty] = useState(false);
  const [syncedUserId, setSyncedUserId] = useState<string | null>(null);

  // Publication state
  const [publishedAt, setPublishedAt] = useState<string | null>(() =>
    isDemoMode ? loadDemoWorkspace('restaurant').publication.publishedAt : null
  );
  const [scheduledAt, setScheduledAt] = useState<string | null>(() =>
    isDemoMode ? loadDemoWorkspace('restaurant').publication.scheduledAt : null
  );
  const [publishAtInput, setPublishAtInput] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());

  // UI & preview state — open Template & design FIRST
  const [activeTab, setActiveTab] = useState<EditorTab>('design');
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [previewScale, setPreviewScale] = useState(1);
  const [previewHeight, setPreviewHeight] = useState(0);
  const [previewCategory, setPreviewCategory] = useState('all');
  const previewStageRef = useRef<HTMLDivElement>(null);

  const [pendingFiles, setPendingFiles] = useState<Record<string, File>>({});
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Periodic clock tick for scheduled publish badge
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  // Initialize Supabase Auth listener
  useEffect(() => {
    if (!supabase) return;
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      setAuthReady(true);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      setAuthReady(true);
      if (!nextSession) {
        setSyncedUserId(null);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  // Load Mumo workspace + draft when authenticated
  useEffect(() => {
    if (!supabase || !session) return;
    let active = true;
    const userId = session.user.id;

    async function loadCloudWorkspace() {
      try {
        await ensureMumoWorkspaceProvisioned();
        const synced = await fetchMumoEditorData();
        const draft = await loadWebsiteDraft(userId, synced);
        const pub = await loadPublicationStatus(synced.branch.id);
        if (!active) return;

        setMumoData(synced);
        setSettings(draft.settings);
        setSavedSettings(draft.settings);
        setSiteExists(draft.exists);
        setSavedExists(draft.exists);
        setSelectedStartTemplate(getBusinessCategory(synced.organisation.businessType));
        setPublishedAt(pub.publishedAt);
        setScheduledAt(pub.scheduledAt);
        setIsDirty(false);
        setPendingFiles({});
        setErrorMsg('');
        setStatusMsg(
          draft.exists ? 'Draft loaded from Mumo' : 'Synced from Mumo · choose a template to start'
        );
      } catch (err) {
        if (!active) return;
        setErrorMsg(err instanceof Error ? err.message : 'Could not load Mumo workspace.');
      } finally {
        if (active) setSyncedUserId(userId);
      }
    }

    void loadCloudWorkspace();
    return () => {
      active = false;
    };
  }, [session]);

  // Keep live preview scaled cleanly to its container
  useEffect(() => {
    const stage = previewStageRef.current;
    if (!stage) return;

    const updateScale = () => {
      const targetWidth = device === 'mobile' ? 375 : 920;
      const styles = getComputedStyle(stage);
      const horizontalPad = parseFloat(styles.paddingLeft) + parseFloat(styles.paddingRight);
      const available = Math.max(0, stage.clientWidth - horizontalPad);
      setPreviewScale(Math.min(1, available / targetWidth));
    };

    const observer = new ResizeObserver(updateScale);
    observer.observe(stage);
    updateScale();
    return () => observer.disconnect();
  }, [device]);

  const isSyncingCloud = Boolean(!isDemoMode && session && syncedUserId !== session.user.id);
  const resolvedInfo = resolveBusinessDetails(mumoData, settings);
  const effectiveBusinessType = resolvedInfo.businessType;
  const missingRequirements = [
    resolvedInfo.address.trim() ? '' : 'A branch address',
    resolvedInfo.phone.trim() ? '' : 'A branch phone number',
  ].filter(Boolean);

  const businessLabel = BUSINESS_TYPE_LABELS[effectiveBusinessType];
  const catalogueNoun = getCatalogueNoun(effectiveBusinessType);
  const isScheduledFuture = Boolean(scheduledAt && Date.parse(scheduledAt) > nowMs);
  const canPublish =
    siteExists && !isSyncingCloud && !isPublishing && !isSaving && missingRequirements.length === 0;

  function updateSettings(patch: Partial<WebsiteSettings>) {
    setSettings((prev) => ({ ...prev, ...patch }));
    setIsDirty(true);
    setStatusMsg('');
    setErrorMsg('');
  }

  function handleDemoProfileChange(nextKey: DemoProfileKey) {
    if (!isDemoMode) return;
    const loaded = loadDemoWorkspace(nextKey);
    setDemoProfile(nextKey);
    setMumoData(loaded.mumoData);
    setSettings(loaded.settings);
    setSavedSettings(loaded.settings);
    setSiteExists(loaded.exists);
    setSavedExists(loaded.exists);
    setSelectedStartTemplate(getBusinessCategory(loaded.mumoData.organisation.businessType));
    setPublishedAt(loaded.publication.publishedAt);
    setScheduledAt(loaded.publication.scheduledAt);
    setPendingFiles({});
    setIsDirty(false);
    setPreviewCategory('all');
    setStatusMsg('');
    setErrorMsg('');
  }

  function handleCreateWebsite(templateId: BusinessCategory = selectedStartTemplate) {
    const tpl = WEBSITE_TEMPLATES.find((t) => t.id === templateId) ?? WEBSITE_TEMPLATES[0];
    const initial = createInitialWebsiteSettings(mumoData, { withDemoMedia: isDemoMode });
    const preset = getDefaultPreset(tpl.businessType);

    const nextOverrides = { ...initial.businessOverrides };
    if (tpl.businessType !== mumoData.organisation.businessType) {
      nextOverrides.businessType = tpl.businessType;
    }

    const withTemplate: WebsiteSettings = {
      ...initial,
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
    };

    setSettings(withTemplate);
    setSavedSettings(withTemplate);
    setSiteExists(true);
    setActiveTab('design');
    setIsDirty(true);
    setStatusMsg('');
    setErrorMsg('');
  }

  function handleResetDraft() {
    setSettings(savedSettings);
    setPendingFiles({});
    setIsDirty(false);
    setSiteExists(savedExists);
    setStatusMsg('');
    setErrorMsg('');
  }

  async function handleRefreshFromMumo() {
    if (isDemoMode) return;
    setIsRefreshing(true);
    setErrorMsg('');
    try {
      const synced = await fetchMumoEditorData();
      setMumoData(synced);
      setStatusMsg('Latest Mumo data loaded');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not refresh Mumo data.');
    } finally {
      setIsRefreshing(false);
    }
  }

  function handleImageUpload(slot: string, event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (files.length === 0) return;

    if (slot.startsWith('item:')) {
      const itemId = slot.slice(5);
      const validUrls: string[] = [];
      const newPending: Record<string, File> = {};

      for (const file of files) {
        const validationError = validateImageFile(file);
        if (validationError) {
          setErrorMsg(validationError);
          continue;
        }
        const previewUrl = URL.createObjectURL(file);
        validUrls.push(previewUrl);
        newPending[`item:${itemId}::${previewUrl}`] = file;
      }

      if (validUrls.length > 0) {
        setPendingFiles((prev) => ({ ...prev, ...newPending }));
        const existing = settings.itemImages[itemId] ?? [];
        updateSettings({
          itemImages: {
            ...settings.itemImages,
            [itemId]: [...existing, ...validUrls],
          },
        });
      }
      return;
    }

    const file = files[0];
    const validationError = validateImageFile(file);
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setPendingFiles((prev) => ({ ...prev, [slot]: file }));

    if (slot === 'logo') {
      updateSettings({ logoUrl: previewUrl });
    } else if (slot === 'hero') {
      updateSettings({ heroImageUrl: previewUrl });
    }
  }

  function handleRemoveItemImage(itemId: string, imageUrl: string) {
    const current = settings.itemImages[itemId] ?? [];
    const next = current.filter((url) => url !== imageUrl);
    const nextMap = { ...settings.itemImages };
    if (next.length > 0) {
      nextMap[itemId] = next;
    } else {
      delete nextMap[itemId];
    }

    setPendingFiles((prev) => {
      const copy = { ...prev };
      delete copy[`item:${itemId}::${imageUrl}`];
      return copy;
    });

    if (imageUrl.startsWith('blob:')) {
      URL.revokeObjectURL(imageUrl);
    }

    updateSettings({ itemImages: nextMap });
  }

  async function persistDraft(): Promise<WebsiteSettings> {
    if (isDemoMode) {
      const saved = await saveDemoDraft(demoProfile, mumoData, settings, pendingFiles, true);
      return saved;
    }
    if (!session) {
      throw new Error('Sign in to your Mumo workspace to save changes.');
    }
    return saveWebsiteDraft(session.user.id, mumoData.branch.id, settings, pendingFiles);
  }

  async function handleSaveDraft() {
    setIsSaving(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const persisted = await persistDraft();
      setSettings(persisted);
      setSavedSettings(persisted);
      setPendingFiles({});
      setSiteExists(true);
      setSavedExists(true);
      setIsDirty(false);
      setStatusMsg('Draft saved');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save website draft.');
    } finally {
      setIsSaving(false);
    }
  }

  async function handlePublish(publishAtIso?: string) {
    if (missingRequirements.length > 0) {
      setErrorMsg(`${missingRequirements.join(' and ')} must be added before publishing.`);
      return;
    }
    if (!siteExists) {
      setErrorMsg('Create your website before publishing.');
      return;
    }

    setIsPublishing(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      let currentSettings = settings;
      if (isDirty || !savedExists) {
        currentSettings = await persistDraft();
        setSettings(currentSettings);
        setSavedSettings(currentSettings);
        setPendingFiles({});
        setSavedExists(true);
        setIsDirty(false);
      }

      const status = isDemoMode
        ? publishDemoWebsite(mumoData, currentSettings, publishAtIso)
        : await publishWebsiteSnapshot(mumoData.branch.id, publishAtIso);

      setPublishedAt(status.publishedAt);
      setScheduledAt(status.scheduledAt);
      setStatusMsg(publishAtIso ? 'Website scheduled' : 'Website published');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not publish website.');
    } finally {
      setIsPublishing(false);
    }
  }

  async function handleSchedulePublish() {
    const target = new Date(publishAtInput);
    if (!publishAtInput || !Number.isFinite(target.valueOf()) || target <= new Date()) {
      setErrorMsg('Choose a future date and time to schedule this website.');
      return;
    }
    await handlePublish(target.toISOString());
  }

  async function handleSignIn(e: FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setIsSigningIn(true);
    setAuthError('');
    const { error } = await supabase.auth.signInWithPassword({
      email: loginEmail.trim(),
      password: loginPassword,
    });
    if (error) setAuthError(error.message);
    setIsSigningIn(false);
  }

  async function handleSignOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
  }

  if (!authReady) {
    return <main className="loading-screen">Connecting to Mumo POS...</main>;
  }

  if (!isDemoMode && !session) {
    return (
      <main className="auth-page">
        <div className="auth-card">
          <MumoBrandWordmark />
          <div className="eyebrow">SETTINGS → WEBSITE STUDIO</div>
          <h1>
            Sign in to your <span>Mumo</span> workspace
          </h1>
          <p className="auth-description">
            Use your Mumo POS account to build, customise, and publish your business website.
          </p>
          <form className="auth-form" onSubmit={(e) => void handleSignIn(e)}>
            <label className="field">
              <span>Email</span>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="owner@business.ug"
              />
            </label>
            <label className="field">
              <span>Password</span>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••••"
              />
            </label>
            {authError && <p className="form-message error-message">{authError}</p>}
            <button type="submit" className="button button-primary auth-submit" disabled={isSigningIn}>
              {isSigningIn ? 'Signing in...' : 'Sign in'}
            </button>
          </form>
        </div>
      </main>
    );
  }

  if (isSyncingCloud) {
    return <main className="loading-screen">Syncing Mumo POS data...</main>;
  }

  // Put Template & design FIRST so the user selects template / business type first
  const tabs: Array<{ id: EditorTab; label: string; icon: 'store' | 'sparkle' | 'menu' }> = [
    { id: 'design', label: 'Template & design', icon: 'sparkle' },
    { id: 'business', label: 'Business & hours', icon: 'store' },
    { id: 'catalogue', label: `${catalogueNoun} & items`, icon: 'menu' },
    { id: 'highlights', label: 'Highlights', icon: 'sparkle' },
  ];

  const liveSiteHref = `${import.meta.env.BASE_URL}s/${settings.siteSlug || 'mumo-site'}`;

  return (
    <div className="studio-shell">
      <div className="studio-dark-stage">
        <header className="studio-floating-nav">
          <div className="studio-nav-left">
            <MumoBrandWordmark />
            <span className="studio-nav-divider" />
            <div className="studio-breadcrumb">
              <span>Settings</span>
              <span>/</span>
              <strong>Website Studio</strong>
            </div>
          </div>

          <div className="studio-nav-right">
            <div
              className="studio-workspace-pill"
              title={`${resolvedInfo.businessName} · ${resolvedInfo.branchName}`}
            >
              <span className="studio-workspace-avatar">
                {resolvedInfo.businessName.slice(0, 1).toUpperCase()}
              </span>
              <span className="studio-workspace-label">
                {resolvedInfo.businessName} · {resolvedInfo.branchName}
              </span>
            </div>

            {siteExists && (
              <div className="studio-nav-actions">
                <button
                  type="button"
                  className="studio-pill-outline"
                  disabled={isSaving || !isDirty}
                  onClick={() => void handleSaveDraft()}
                >
                  {isSaving ? 'Saving...' : 'Save draft'}
                </button>

                {publishedAt && (
                  <a
                    href={liveSiteHref}
                    target="_blank"
                    rel="noreferrer"
                    className="studio-pill-outline"
                  >
                    <Icon name="globe" size={14} />
                    <span>View live site</span>
                  </a>
                )}

                <button
                  type="button"
                  className="studio-pill-orange"
                  disabled={!canPublish}
                  title={
                    missingRequirements.length > 0
                      ? 'Add a branch address and phone before publishing'
                      : undefined
                  }
                  onClick={() => void handlePublish()}
                >
                  {isPublishing
                    ? 'Publishing...'
                    : publishedAt
                      ? 'Publish updates'
                      : 'Publish website'}
                </button>
              </div>
            )}

            {session && (
              <button
                type="button"
                className="studio-signout-pill"
                onClick={() => void handleSignOut()}
                title={`Signed in as ${session.user.email ?? 'Owner'}`}
              >
                Sign out
              </button>
            )}
          </div>
        </header>

        <div className="studio-hero-banner">
          <div className="studio-hero-main">
            <div className="studio-amber-badge">
              <span className="studio-amber-dot" />
              <span>
                {isDemoMode
                  ? `Demo Pitch Workspace · ${businessLabel}`
                  : `Connected to Mumo POS · ${businessLabel}`}
              </span>
            </div>

            <h1>
              Your Business Website in <span>Website Studio</span>
            </h1>

            <p className="studio-hero-subtitle">
              {getTemplateSubtitle(effectiveBusinessType)} Every edit updates the live preview
              instantly without changing your Mumo POS data.
            </p>

            <div className="studio-hero-cta-row">
              {!siteExists ? (
                <button
                  type="button"
                  className="studio-pill-orange studio-pill-lg"
                  onClick={() => handleCreateWebsite(selectedStartTemplate)}
                >
                  <Icon name="plus" size={16} />
                  <span>Create website</span>
                </button>
              ) : (
                <button
                  type="button"
                  className="studio-pill-orange studio-pill-lg"
                  disabled={!canPublish}
                  onClick={() => void handlePublish()}
                >
                  <span>
                    {isPublishing
                      ? 'Publishing...'
                      : publishedAt
                        ? 'Publish updates'
                        : 'Publish website'}
                  </span>
                  <Icon name="arrow" size={15} />
                </button>
              )}

              {siteExists && publishedAt && (
                <a
                  href={liveSiteHref}
                  target="_blank"
                  rel="noreferrer"
                  className="studio-pill-outline studio-pill-lg"
                >
                  <Icon name="external" size={15} />
                  <span>Open {liveSiteHref}</span>
                </a>
              )}
            </div>

            <div className="studio-trust-chips">
              <span className="studio-glass-chip">✓ Auto-filled from Mumo</span>
              <span className="studio-glass-chip">✓ Website-only overrides</span>
              <span className="studio-glass-chip">✓ {businessLabel} template</span>
            </div>

            <div className="studio-live-counter">
              <span className="studio-green-dot" />
              <span>
                <strong>
                  {isDirty
                    ? 'Unpublished changes'
                    : statusMsg ||
                      (isScheduledFuture
                        ? 'Scheduled'
                        : publishedAt
                          ? 'Published live'
                          : 'Draft mode')}
                </strong>{' '}
                · {mumoData.branch.currency} · {mumoData.branch.timezone}
              </span>
            </div>
          </div>

          {isDemoMode && (
            <div className="studio-demo-panel">
              <span className="studio-demo-label">Switch business type to preview</span>
              <div className="demo-profile-switcher" role="group" aria-label="Demo business type">
                {(
                  [
                    ['restaurant', 'Restaurant'],
                    ['salon', 'Salon & Beauty'],
                    ['hotel', 'Hotel'],
                    ['hospital', 'Hospital'],
                    ['retail', 'Retail'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    className={`demo-pill ${demoProfile === key ? 'active' : ''}`}
                    onClick={() => handleDemoProfileChange(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <span className="studio-demo-hint">
                Drafts, uploaded photos &amp; live sites persist locally in this browser.
              </span>
            </div>
          )}
        </div>
      </div>

      <main className="studio-workspace" id="website">
        {errorMsg && (
          <div className="inline-message error-message" role="alert">
            <span>{errorMsg}</span>
            <button type="button" onClick={() => setErrorMsg('')} aria-label="Dismiss error">
              ×
            </button>
          </div>
        )}

        <section className="builder-layout">
          <div className="editor-card">
            <div className="editor-card-heading">
              <div>
                <h2>Website settings</h2>
                <p>Select your template first, then customise details for the website only.</p>
              </div>
              <span className="auto-template-label">{businessLabel} template</span>
            </div>

            {siteExists ? (
              <>
                <div className="editor-tabs" role="tablist" aria-label="Website settings sections">
                  {tabs.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={activeTab === tab.id}
                      aria-label={tab.label}
                      className={`editor-tab ${activeTab === tab.id ? 'selected' : ''}`}
                      onClick={() => setActiveTab(tab.id)}
                    >
                      <Icon name={tab.icon} size={15} />
                      <span>{tab.label}</span>
                    </button>
                  ))}
                </div>

                <div className="editor-content">
                  {activeTab === 'design' && (
                    <DesignPanel
                      data={mumoData}
                      settings={settings}
                      updateSettings={updateSettings}
                      onImageUpload={handleImageUpload}
                    />
                  )}

                  {activeTab === 'business' && (
                    <BusinessPanel
                      data={mumoData}
                      settings={settings}
                      updateSettings={updateSettings}
                      missingRequirements={missingRequirements}
                      onRefresh={() => void handleRefreshFromMumo()}
                      isRefreshing={isRefreshing}
                      canRefreshFromMumo={!isDemoMode}
                    />
                  )}

                  {activeTab === 'catalogue' && (
                    <div id="catalogue">
                      <CataloguePanel
                        data={mumoData}
                        settings={settings}
                        updateSettings={updateSettings}
                        onImageUpload={handleImageUpload}
                        onRemoveItemImage={handleRemoveItemImage}
                      />
                    </div>
                  )}

                  {activeTab === 'highlights' && (
                    <HighlightsPanel
                      data={mumoData}
                      settings={settings}
                      updateSettings={updateSettings}
                      publishAt={publishAtInput}
                      scheduledAt={scheduledAt}
                      onPublishAtChange={setPublishAtInput}
                      onSchedulePublish={() => void handleSchedulePublish()}
                      isPublishing={isPublishing}
                      canPublish={canPublish}
                    />
                  )}
                </div>

                <div className="editor-footer">
                  <span>
                    <Icon name="check" size={14} />
                    POS records stay untouched by website overrides
                  </span>
                  <div className="editor-footer-actions">
                    {isDirty && (
                      <button
                        type="button"
                        className="button button-secondary"
                        onClick={handleResetDraft}
                      >
                        Reset
                      </button>
                    )}
                    <button
                      type="button"
                      className="button button-primary"
                      disabled={isSaving || !isDirty}
                      onClick={() => void handleSaveDraft()}
                    >
                      {isSaving ? 'Saving...' : 'Save draft'}
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="create-site-empty">
                <div className="create-site-icon">
                  <Icon name="sparkle" size={22} />
                </div>
                <h3>Choose your business template first</h3>
                <p>
                  Select the template model that fits your business, then tap Create website to
                  build your layout automatically.
                </p>

                <div className="template-picker-grid create-site-templates">
                  {WEBSITE_TEMPLATES.map((tpl) => {
                    const isSelected = selectedStartTemplate === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        className={`template-option-card ${isSelected ? 'selected' : ''}`}
                        onClick={() => setSelectedStartTemplate(tpl.id)}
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

                <button
                  type="button"
                  className="studio-pill-orange studio-pill-lg"
                  style={{ marginTop: 18 }}
                  onClick={() => handleCreateWebsite(selectedStartTemplate)}
                >
                  <Icon name="plus" size={15} />
                  <span>Create website</span>
                </button>
              </div>
            )}
          </div>

          <section className="preview-card" aria-label="Live website preview">
            <div className="preview-toolbar">
              <div className="preview-title">
                <span className="live-dot" />
                <div>
                  <strong>Live preview</strong>
                  <span>Customer view updates as you edit</span>
                </div>
              </div>

              <div className="preview-tools">
                <span className="preview-device-label">Preview as</span>
                <div className="device-toggle" role="group" aria-label="Preview device">
                  <button
                    type="button"
                    className={device === 'desktop' ? 'selected' : ''}
                    aria-label="Desktop preview"
                    aria-pressed={device === 'desktop'}
                    onClick={() => setDevice('desktop')}
                  >
                    <Icon name="desktop" size={16} />
                  </button>
                  <button
                    type="button"
                    className={device === 'mobile' ? 'selected' : ''}
                    aria-label="Mobile preview"
                    aria-pressed={device === 'mobile'}
                    onClick={() => setDevice('mobile')}
                  >
                    <Icon name="mobile" size={16} />
                  </button>
                </div>
              </div>
            </div>

            <div ref={previewStageRef} className={`preview-stage ${device}`}>
              <div
                className="preview-canvas"
                style={{
                  width: `${(device === 'mobile' ? 375 : 920) * previewScale}px`,
                  height: previewHeight ? `${previewHeight * previewScale}px` : undefined,
                }}
              >
                <WebsitePreview
                  data={mumoData}
                  settings={settings}
                  activeCategory={previewCategory}
                  onCategory={setPreviewCategory}
                  previewScale={previewScale}
                  onFrameResize={setPreviewHeight}
                />
              </div>
            </div>

            <div className="preview-footnote">
              <span>
                <Icon name="eye" size={14} />
                {publishedAt
                  ? 'Public page shows the last published version'
                  : 'Preview only — press Publish website to go live'}
              </span>
              {publishedAt ? (
                <a className="site-url site-url-link" href={liveSiteHref} target="_blank" rel="noreferrer">
                  {isScheduledFuture
                    ? `Scheduled for ${new Date(scheduledAt!).toLocaleString()}`
                    : liveSiteHref}
                </a>
              ) : (
                <span className="site-url">
                  {isScheduledFuture
                    ? `Scheduled for ${new Date(scheduledAt!).toLocaleString()}`
                    : liveSiteHref}
                </span>
              )}
            </div>
          </section>
        </section>
      </main>
    </div>
  );
}

export default App;