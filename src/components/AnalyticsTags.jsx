import React from 'react';
import siteConfig from '../lib/site-config';

/**
 * Renders the third-party analytics tags from siteConfig.analyticsTags.
 * Mounted once, on production builds only (import.meta.env.PROD).
 */
function AnalyticsTags() {
  const { ga4, clarity, gtm, cloudflare, plausible } = siteConfig.analyticsTags;

  const ga4Inline = `
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    window.gtag = gtag;
    gtag('js', new Date());
    gtag('config', '${ga4.id}');
  `;

  const gtmInline = `
    (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
    new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
    j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
    'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
    })(window,document,'script','dataLayer','${gtm.id}');
  `;

  const clarityInline = `
    (function(c,l,a,r,i,t,y){
    c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
    t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
    y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
    })(window, document, "clarity", "script", "${clarity.id}");
  `;

  return (
    <>
      {/* Google Analytics 4 */}
      <script
        async
        src={`https://www.googletagmanager.com/gtag/js?id=${ga4.id}`}
      />
      <script dangerouslySetInnerHTML={{ __html: ga4Inline }} />

      {/* Google Tag Manager */}
      <script dangerouslySetInnerHTML={{ __html: gtmInline }} />
      <noscript>
        <iframe
          src={`https://www.googletagmanager.com/ns.html?id=${gtm.id}`}
          height="0"
          width="0"
          style={{ display: 'none', visibility: 'hidden' }}
          title="gtm"
        />
      </noscript>

      {/* Microsoft Clarity */}
      <script dangerouslySetInnerHTML={{ __html: clarityInline }} />

      {/* Cloudflare Web Analytics */}
      <script
        defer
        src={`https://static.cloudflareinsights.com/beacon.min.js`}
        data-cf-beacon={JSON.stringify({ token: cloudflare.token })}
      />

      {/* Plausible */}
      <script
        defer
        data-domain={plausible.domain}
        src={plausible.src}
      />
    </>
  );
}

export default AnalyticsTags;
