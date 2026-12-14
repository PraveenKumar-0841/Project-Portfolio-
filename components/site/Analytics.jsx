import Script from 'next/script'
import { SITE_URL } from '@/lib/site'

// Google Analytics 4. Page views: GA sends the first one on load, and GA4 "enhanced measurement"
// (browser-history page changes) records client-side navigation, so no manual page_view is sent
// (that would double-count).
//
// Privacy: loads only on the production domain, never on /admin, and not at all for visitors
// whose browser sends Global Privacy Control or Do Not Track. Ads features, Google signals and
// ad personalisation are off; no user IDs or personal data are ever sent.
// Set NEXT_PUBLIC_GA_ID to turn analytics on; with no ID nothing is loaded.
const GA_ID = (process.env.NEXT_PUBLIC_GA_ID || '').trim()
const GA_HOST = new URL(SITE_URL).hostname

const loader = `
(function () {
  var id = ${JSON.stringify(GA_ID)};
  var l = window.location, n = navigator;
  if (l.hostname !== ${JSON.stringify(GA_HOST)}) return;
  if (l.pathname.indexOf('/admin') === 0) return;
  if (n.globalPrivacyControl === true || n.doNotTrack === '1' || window.doNotTrack === '1') return;
  window.dataLayer = window.dataLayer || [];
  function gtag() { dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
  gtag('js', new Date());
  gtag('config', id, { allow_google_signals: false, allow_ad_personalization_signals: false });
  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
  document.head.appendChild(s);
})();
`

export default function Analytics() {
  if (!/^G-[A-Z0-9]+$/.test(GA_ID)) return null
  return <Script id="ga4" strategy="afterInteractive">{loader}</Script>
}
