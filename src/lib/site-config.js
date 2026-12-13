// Site-wide configuration shared by the app.
//
// analyticsTags lists the third-party analytics scripts loaded on the
// production build only (see components/AnalyticsTags.jsx). Preview builds
// never load them. Shipsite keeps these ids current from the owner's
// settings, so an id change needs no code change.

export const siteConfig = {
  name: 'Online Repeater',
  url: 'https://repeater.online',
  analyticsTags: {
    // Google Analytics 4 (gtag.js)
    ga4: 'G-9QL6RZ2NJD',
    // Microsoft Clarity
    clarity: 'zr7l5mnha8',
    // Google Tag Manager
    gtm: 'GTM-M3W8J8H6',
    // Cloudflare Web Analytics
    cloudflare: '96fc737e454d43ca96d404cd5b096224',
    // Plausible (self-hosted)
    plausible: {
      src: 'https://plausible.shipsolo.io/js/script.js',
      domain: 'repeater.online',
    },
  },
};

export default siteConfig;
