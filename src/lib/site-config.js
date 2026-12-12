// Site-wide configuration shared by the app.
//
// analyticsTags lists the third-party analytics scripts loaded on the
// production build only (see components/AnalyticsTags.jsx). Preview builds
// never load them.

export const siteConfig = {
  name: 'Online Repeater',
  url: 'https://repeater.online',
  analyticsTags: {
    // Google Analytics 4 (gtag.js)
    ga4: {
      id: 'G-XXXXXXXXXX',
    },
    // Microsoft Clarity
    clarity: {
      id: 'XXXXXXXXXX',
    },
    // Google Tag Manager
    gtm: {
      id: 'GTM-XXXXXXX',
    },
    // Cloudflare Web Analytics
    cloudflare: {
      token: 'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
    },
    // Plausible (self-hosted / cloud)
    plausible: {
      domain: 'repeater.online',
      src: 'https://plausible.io/js/script.js',
    },
  },
};

export default siteConfig;
