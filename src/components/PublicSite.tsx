import { useEffect, useState } from 'react';
import { loadPublishedWebsite, resolveBusinessDetails } from '../lib/website';
import type { PublishedWebsitePayload } from '../types';
import { WebsitePreview } from './WebsitePreview';

interface PublicSiteProps {
  siteSlug: string;
}

export function PublicSite({ siteSlug }: PublicSiteProps) {
  const [payload, setPayload] = useState<PublishedWebsitePayload | null | undefined>(undefined);
  const [error, setError] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');

  useEffect(() => {
    let active = true;
    setPayload(undefined);
    setError('');
    setActiveCategory('all');

    loadPublishedWebsite(siteSlug)
      .then((result) => {
        if (active) setPayload(result);
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Could not load this website.');
        }
      });

    return () => {
      active = false;
    };
  }, [siteSlug]);

  useEffect(() => {
    if (!payload) return;
    const prevTitle = document.title;
    const info = resolveBusinessDetails(payload, payload.settings);
    document.title = `${info.businessName} | ${info.branchName}`;
    return () => {
      document.title = prevTitle;
    };
  }, [payload]);

  if (error) {
    return (
      <main className="public-state">
        <h1>Website unavailable</h1>
        <p>{error}</p>
        <a href={import.meta.env.BASE_URL} className="button button-secondary">
          Back to Website Studio
        </a>
      </main>
    );
  }

  if (payload === undefined) {
    return <main className="public-state">Loading website...</main>;
  }

  if (!payload) {
    return (
      <main className="public-state">
        <h1>Website not found</h1>
        <p>This website address has not been published yet.</p>
        <a href={import.meta.env.BASE_URL} className="button button-secondary">
          Open Website Studio
        </a>
      </main>
    );
  }

  return (
    <main className="public-site-shell">
      <WebsitePreview
        data={payload}
        settings={payload.settings}
        activeCategory={activeCategory}
        onCategory={setActiveCategory}
      />
    </main>
  );
}