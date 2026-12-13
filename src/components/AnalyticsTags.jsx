import { useEffect } from 'react';
import { fetchAnalyticsTags } from '../lib/site-config';

// Production-only analytics tags, read at runtime from the site's own
// settings (the Worker's /api/_site/settings route, backed by D1). This
// component renders nothing: in one effect gated on the production build it
// reads analyticsTags and, only when configured, appends each vendor's
// script to document.head with document.createElement('script'). The vendor
// bootstraps below are ordinary code, never script text. Cloudflare's own
// injected beacon is Cloudflare's business and is never removed here.

function appendScript(attrs) {
  const s = document.createElement('script');
  Object.entries(attrs).forEach(([key, value]) => {
    if (value === undefined || value === null || value === false) return;
    s.setAttribute(key, value === true ? '' : String(value));
  });
  document.head.appendChild(s);
  return s;
}

function loadTags(analyticsTags) {
  const { ga4, clarity, gtm, cloudflare, plausible } = analyticsTags || {};

  if (ga4) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', ga4);
    appendScript({ src: `https://www.googletagmanager.com/gtag/js?id=${ga4}`, async: true });
  }

  if (clarity) {
    window.clarity = window.clarity || function () {
      (window.clarity.q = window.clarity.q || []).push(arguments);
    };
    appendScript({ src: `https://www.clarity.ms/tag/${clarity}`, async: true });
  }

  if (gtm) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    appendScript({ src: `https://www.googletagmanager.com/gtm.js?id=${gtm}`, async: true });
  }

  if (cloudflare) {
    appendScript({
      src: 'https://static.cloudflareinsights.com/beacon.min.js',
      defer: true,
      'data-cf-beacon': JSON.stringify({ token: cloudflare }),
    });
  }

  if (plausible && plausible.src) {
    appendScript({
      src: plausible.src,
      defer: true,
      'data-domain': plausible.domain,
    });
  }
}

function AnalyticsTags() {
  useEffect(() => {
    if (!import.meta.env.PROD) return;
    let cancelled = false;

    fetchAnalyticsTags()
      .then((analyticsTags) => {
        if (!cancelled && analyticsTags) loadTags(analyticsTags);
      })
      .catch(() => {
        // Analytics must never break the page.
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return null;
}

export default AnalyticsTags;
