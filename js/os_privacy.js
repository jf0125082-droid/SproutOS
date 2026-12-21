/* ============================================================
   SproutOS — ad blocker (real, but limited to what SproutOS controls)
   Blocks navigation to known ad / tracker / pop-up hosts:
     • links clicked anywhere in SproutOS (games, Movies, Sprout AI…)
     • addresses typed into the Browser app
   It cannot filter ads inside a page that opens in its own browser tab,
   and it is NOT a VPN: it does not hide your IP address.
   ============================================================ */
(function () {
'use strict';
const OS = window.OS;
OS.AD_HOSTS = ('doubleclick.net googlesyndication.com googleadservices.com adservice.google.com google-analytics.com googletagmanager.com googletagservices.com ' +
  'adnxs.com adsrvr.org taboola.com outbrain.com criteo.com criteo.net pubmatic.com rubiconproject.com openx.net casalemedia.com amazon-adsystem.com ' +
  'scorecardresearch.com quantserve.com quantcount.com hotjar.com mixpanel.com segment.io segment.com adcolony.com unityads.unity3d.com applovin.com ' +
  'moatads.com adform.net 33across.com bidswitch.net smartadserver.com yieldmo.com media.net propellerads.com popads.net popcash.net exoclick.com juicyads.com ' +
  'trafficjunky.com adsterra.com revcontent.com mgid.com zedo.com infolinks.com adroll.com adcash.com clickadu.com hilltopads.net richpush.co onclickads.net ' +
  'ad.doubleclick.net pagead2.googlesyndication.com stats.g.doubleclick.net analytics.twitter.com ads.twitter.com ads.linkedin.com px.ads.linkedin.com ' +
  'facebook.net connect.facebook.net pixel.facebook.com ads.facebook.com tiktok-analytics.com analytics.tiktok.com bat.bing.com clarity.ms ' +
  'chartbeat.com chartbeat.net newrelic.com nr-data.net fullstory.com crazyegg.com mouseflow.com optimizely.com branch.io adjust.com appsflyer.com ' +
  'inmobi.com mopub.com vungle.com chartboost.com ironsrc.com supersonicads.com tapjoy.com fyber.com smaato.net spotxchange.com spotx.tv teads.tv ' +
  'sharethrough.com triplelift.com lijit.com sovrn.com conversantmedia.com contextweb.com advertising.com adtechus.com turn.com eyeota.net bluekai.com ' +
  'demdex.net krxd.net rlcdn.com agkn.com mathtag.com tapad.com exelator.com liadm.com id5-sync.com ads-twitter.com yandex.ru/ads mc.yandex.ru').split(/\s+/).filter(h => h && h.indexOf('/') < 0);
OS.hostOf = u => { try { return new URL(u, location.href).hostname.toLowerCase().replace(/^www\./, ''); } catch (e) { return ''; } };
OS.isAdHost = u => { const h = OS.hostOf(u); if (!h) return false; return OS.AD_HOSTS.some(d => h === d || h.endsWith('.' + d)); };
OS.countBlock = () => { OS.S.blockedCount = (OS.S.blockedCount || 0) + 1; OS.save(); };
OS.adblockOn = () => !!(OS.S && OS.S.prefs && OS.S.prefs.adblock);

// links clicked anywhere in SproutOS
document.addEventListener('click', e => {
  if (!OS.adblockOn()) return;
  const a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
  const href = a.getAttribute('href'); if (!/^https?:/i.test(href) || !OS.isAdHost(href)) return;
  e.preventDefault(); e.stopPropagation(); OS.countBlock(); OS.toast && OS.toast('Ad blocker stopped a link to ' + OS.hostOf(href));
}, true);
})();
