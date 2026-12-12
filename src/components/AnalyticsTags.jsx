import { useEffect } from 'react';
import { siteConfig } from '../lib/site-config';

// Mounts the site's analytics tags on the production build only.
// Renders nothing; every id comes from siteConfig.analyticsTags.
export default function AnalyticsTags() {
  useEffect(() => {
    if (!import.meta.env.PROD) return;
    const tags = siteConfig.analyticsTags || {};

    const addScript = (attrs) => {
      const s = document.createElement('script');
      Object.entries(attrs).forEach(([k, v]) => s.setAttribute(k, v));
      s.async = true;
      document.head.appendChild(s);
    };

    if (tags.ga4) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      window.gtag('config', tags.ga4);
      addScript({ src: `https://www.googletagmanager.com/gtag/js?id=${tags.ga4}` });
    }

    if (tags.clarity) {
      window.clarity = window.clarity || function () {
        (window.clarity.q = window.clarity.q || []).push(arguments);
      };
      addScript({ src: `https://www.clarity.ms/tag/${tags.clarity}` });
    }

    if (tags.gtm) {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
      addScript({ src: `https://www.googletagmanager.com/gtm.js?id=${tags.gtm}` });
    }

    if (tags.cloudflare) {
      addScript({
        src: 'https://static.cloudflareinsights.com/beacon.min.js',
        'data-cf-beacon': JSON.stringify({ token: tags.cloudflare })
      });
    }

    if (tags.plausible && tags.plausible.src) {
      addScript({
        src: tags.plausible.src,
        'data-domain': tags.plausible.domain || ''
      });
    }
  }, []);

  return null;
}
