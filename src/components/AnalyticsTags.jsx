import { useEffect } from 'react';
import siteConfig from '../lib/site-config';

function appendScript(attrs) {
  const s = document.createElement('script');
  Object.entries(attrs).forEach(([key, value]) => {
    if (value === undefined || value === null || value === false) return;
    s.setAttribute(key, value === true ? '' : String(value));
  });
  document.head.appendChild(s);
  return s;
}

/**
 * Loads the third-party analytics tags from siteConfig.analyticsTags.
 * Renders nothing; appends the vendor scripts to document.head in an
 * effect, on the production build only (import.meta.env.PROD). Preview
 * and dev builds never load them. Each tag only when its key exists.
 */
function AnalyticsTags() {
  useEffect(() => {
    if (!import.meta.env.PROD) return;
    const { ga4, clarity, gtm, cloudflare, plausible } = siteConfig.analyticsTags || {};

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
  }, []);

  return null;
}

export default AnalyticsTags;
