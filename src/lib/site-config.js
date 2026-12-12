// The site's own settings. Shipsite keeps analyticsTags current from the
// owner's settings, so a later id change needs no code change.
const siteConfig = {
  analyticsTags: {
    ga4: 'G-9QL6RZ2NJD',
    clarity: 'zr7l5mnha8',
    cloudflare: '96fc737e454d43ca96d404cd5b096224',
    gtm: 'GTM-M3W8J8H6',
    plausible: {
      src: 'https://plausible.shipsolo.io/js/script.js',
      domain: 'repeater.online'
    }
  }
};

export default siteConfig;
export { siteConfig };
