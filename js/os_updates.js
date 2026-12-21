/* ============================================================
   SproutOS — update log ("What's new")
   Quiet by design: a small tray button with a dot until you open it,
   a section in Settings → About, and a step in the tour.
   ============================================================ */
(function () {
'use strict';
const OS = window.OS, { esc, el } = OS;

OS.CHANGELOG = [
  { v: '1.12', d: 'Dec 19, 2026', title: 'Sprout Movies, rebuilt', items: [
    'A streaming-style layout: a featured banner that rotates, plus rows for trending, popular, top rated, in theaters and TV.',
    'Separate Movies and TV Shows pages with genre chips, a faster search, and My List.',
    'Browser search now shows its own results page (Wikipedia, your games, and one-tap search engines) instead of a blank Brave page. Trailers now play inside Sprout Movies, and a new Free Movies tab plays full-length public-domain films from the Internet Archive right in the app.',
    'Where to watch shows the real services that carry a title and opens their page in the Browser app.',
    'Removed the extra filters, watched tracking and import/export to keep it simple.' ] },
  { v: '1.11', d: 'Dec 19, 2026', title: 'Ad blocker', items: [
    'New ad blocker in Settings → Privacy. It stops known ad, pop-up and tracking sites from opening in the Browser or from links inside SproutOS.',
    'New option to clear your game history when you shut down.' ] },
  { v: '1.10', d: 'Dec 19, 2026', title: 'Buttons fill up', items: [
    'Hovering a button now fills it with a rising wave, like a cup filling up. It also works with the keyboard, and turns off with Reduce motion.' ] },
  { v: '1.9', d: 'Dec 19, 2026', title: 'Sprout Movies and in-browser search', items: [
    'Sprout Movies now has a movie and TV catalog with search, filters, a watchlist and detail pages with cast and similar titles.',
    'Searching in the Browser stays inside SproutOS. Brave opens only when you press its button.',
    'Added this update log.' ] },
  { v: '1.8', d: 'Dec 19, 2026', title: 'Animations and a guided tour', items: [
    'Account setup slides between steps and ends with confetti.',
    'New first-run tour that points out the desktop, taskbar and apps. Replay it in Settings → About.',
    'Smoother hover effects on icons, cards and menus.' ] },
  { v: '1.7', d: 'Dec 19, 2026', title: 'Forgot your sign-in?', items: [
    'The lock screen now has a “Forgot…” button for PIN, pattern and password sign-ins.',
    'Tidier pattern pad and lock screen buttons.' ] },
  { v: '1.6', d: 'Dec 19, 2026', title: 'Banners, search and new apps', items: [
    'Every game has a banner.',
    'Search fixed. Anything you type that is not a game can be searched on Brave.',
    'New Store apps: Text Editor, UI Lab, Pomodoro, Sprout AI, Sprout Modeler and Sprout Movies.' ] },
  { v: '1.5', d: 'Dec 18, 2026', title: 'Bigger games library', items: [
    'Imported 887 games. The built-in Sprout games were removed.' ] },
  { v: '1.4', d: 'Dec 18, 2026', title: 'More ways to sign in', items: [
    'PIN and pattern sign-in.',
    'Browser is now its own app, separate from Games.',
    'Full-width taskbar with Wi-Fi, battery and clock.',
    'Many more Settings sections.' ] },
  { v: '1.3', d: 'Dec 17, 2026', title: 'Languages and personalization', items: [
    '54 languages for the main screens.',
    'New wallpapers and cursors, plus your own photo wallpaper.' ] },
  { v: '1.2', d: 'Dec 16, 2026', title: 'SproutOS desktop', items: [
    'Rebuilt as a desktop with a setup wizard, lock screen, windows and a taskbar.' ] },
  { v: '1.0', d: 'Dec 15, 2026', title: 'SproutOS launches', items: [
    'A personal games browser with the sprout-in-a-cup logo.' ] }
];
OS.latestUpdate = () => OS.CHANGELOG[0];
OS.hasNewUpdate = () => OS.S.seenUpdate !== OS.latestUpdate().v;
OS.markUpdatesSeen = () => { if (OS.hasNewUpdate()) { OS.S.seenUpdate = OS.latestUpdate().v; OS.save(); OS.emit && OS.emit('updates'); } };

OS.updateLogEl = function (limit) {
  const box = el('div', 'oupd');
  box.innerHTML = OS.CHANGELOG.slice(0, limit || OS.CHANGELOG.length).map((u, i) =>
    '<section class="ou-e' + (i === 0 ? ' latest' : '') + '"><header><b>' + esc(u.title) + '</b><span>v' + esc(u.v) + ' · ' + esc(u.d) + (i === 0 ? ' <em>Latest</em>' : '') + '</span></header><ul>' + u.items.map(t => '<li>' + esc(t) + '</li>').join('') + '</ul></section>').join('');
  return box;
};
OS.updateLog = function () { OS.markUpdatesSeen(); return OS.modal({ title: 'What’s new in SproutOS', body: OS.updateLogEl(), buttons: [{ label: 'Close', primary: true, value: true }] }); };
})();
