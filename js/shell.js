/* ============================================================
   SproutOS shell: tabs, omnibox, launcher, catalog, hub, player,
   link importer, settings.  Built-in games live in games_*.js
   ============================================================ */
(function () {
'use strict';
const LOGO = 'logo.png';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const div = (cls, html) => { const e = document.createElement('div'); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const fmtN = n => typeof n === 'number' ? (Number.isInteger(n) ? n.toLocaleString() : String(+n.toFixed(2))) : String(n);
const PALETTE = [['#6FA876', '#2F5D44'], ['#5B9BD5', '#2B4C7E'], ['#F2A65A', '#B5562B'], ['#B48EE0', '#5B3A8E'], ['#EF7B8A', '#9C2F47'], ['#4FC3B5', '#1B6B63']];

/* ---------------- storage ---------------- */
const mem = {};
const store = {
  get(k, d) { try { const v = localStorage.getItem('sprout.' + k); if (v !== null) return JSON.parse(v); } catch (e) { } return (k in mem) ? mem[k] : d; },
  set(k, v) { mem[k] = v; try { localStorage.setItem('sprout.' + k, JSON.stringify(v)); } catch (e) { } }
};

/* ---------------- settings ---------------- */
const prefersDark = (() => { try { return matchMedia('(prefers-color-scheme: dark)').matches; } catch (e) { return false; } })();
const DEF = { theme: prefersDark ? 'moss' : 'sprout', cardMin: 190, sound: true, motion: true, embed: false };
let SET = Object.assign({}, DEF, store.get('settings', {}));
function applySettings() {
  const r = document.documentElement;
  if (SET.theme === 'sprout') r.removeAttribute('data-sprout'); else r.setAttribute('data-sprout', SET.theme);
  r.style.setProperty('--cardMin', SET.cardMin + 'px');
  document.body.classList.toggle('nomotion', !SET.motion);
}
function saveSettings() { store.set('settings', SET); applySettings(); }

/* ---------------- audio ---------------- */
let AC = null;
function beep(f = 440, d = .1, type = 'sine', v = .05) {
  if (!SET.sound) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume();
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(v, AC.currentTime);
    g.gain.exponentialRampToValueAtTime(.0001, AC.currentTime + d);
    o.connect(g); g.connect(AC.destination); o.start(); o.stop(AC.currentTime + d);
  } catch (e) { }
}

/* ---------------- user data ---------------- */
let FAV = new Set(store.get('favs', []));
let RECENT = store.get('recent', []);
let PLAYS = store.get('plays', {});
let SCORES = store.get('scores', {});
let LINKS = store.get('links', []);
let TEMP = [];

/* ---------------- catalog ---------------- */
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function hostOf(u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } }
const BUILTIN = [].map((g, i) => Object.assign({ kind: 'builtin', added: i, _s: (g.title + ' ' + g.cat + ' ' + (g.tags || '')).toLowerCase() }, g));
const CAT = { list: [], byId: {}, cats: [] };
function linkEntry(l, i) {
  const hh = hash(l.u), hue = hh % 360, host = hostOf(l.u);
  const first = Array.from((l.t || '?').trim())[0] || '?';
  return {
    kind: 'link', id: 'l' + hh.toString(36), title: l.t, cat: l.c || 'Web', url: l.u, host,
    icon: first.toUpperCase(), c: ['hsl(' + hue + ' 60% 46%)', 'hsl(' + ((hue + 45) % 360) + ' 55% 26%)'],
    added: 1000 + (l.a || i || 0), desc: 'An imported link. It opens from SproutOS in its own tab.', controls: 'Controls depend on the site.',
    _s: (l.t + ' ' + (l.c || 'Web') + ' ' + host).toLowerCase()
  };
}
function rebuild() {
  const list = BUILTIN.slice(); CAT.byId = {};
  list.forEach(g => CAT.byId[g.id] = g);
  const add = e => { while (CAT.byId[e.id]) e.id += 'x'; CAT.byId[e.id] = e; list.push(e); };
  (window.BREW_GAMES || []).forEach((b, i) => { const e = linkEntry({ t: b[0], u: window.BREW_BASE + b[1] + '/', c: b[2] || 'Web games', a: i }, i); e.desc = 'A web game. It opens from SproutOS in its own tab.'; add(e); });
  LINKS.forEach((l, i) => add(linkEntry(l, i)));
  TEMP.forEach(e => add(e));
  CAT.list = list;
  const cc = {}; list.forEach(g => cc[g.cat] = (cc[g.cat] || 0) + 1);
  CAT.cats = Object.keys(cc).sort((a, b) => cc[b] - cc[a] || a.localeCompare(b)).map(k => [k, cc[k]]);
}
rebuild();

/* ---------------- link parsing ---------------- */
function safeUrl(s) {
  s = String(s || '').trim(); if (!s) return null;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) { if (/^www\./i.test(s)) s = 'https://' + s; else return null; }
  try { const x = new URL(s); if (x.protocol !== 'http:' && x.protocol !== 'https:') return null; return x.href; } catch (e) { return null; }
}
function splitCSV(l) { const out = []; l.replace(/("([^"]*)"|[^,]+)/g, (m, a, b) => { out.push(b !== undefined ? b : a); return m; }); return out; }
function titleFromUrl(u) {
  try {
    const x = new URL(u); let seg = decodeURIComponent(x.pathname.split('/').filter(Boolean).pop() || '').replace(/\.[a-z0-9]{1,5}$/i, '').replace(/[-_+]+/g, ' ').trim();
    if (!seg || seg.length < 3) seg = x.hostname.replace(/^www\./, '').replace(/\.[a-z]+$/i, '');
    return seg.replace(/\b\w/g, c => c.toUpperCase());
  } catch (e) { return 'Game'; }
}
function parseLinks(text) {
  const out = [], bad = []; text = (text || '').trim();
  if (!text) return { out, bad };
  let items = null;
  if (text[0] === '[' || text[0] === '{') {
    try {
      let j = JSON.parse(text); if (!Array.isArray(j)) j = j.games || j.links || [];
      items = j.map(x => typeof x === 'string' ? { url: x } : { title: x.title || x.name || x.t, url: x.url || x.link || x.u || x.href, cat: x.cat || x.category || x.c || x.genre });
    } catch (e) { items = null; }
  }
  if (!items) {
    items = text.split(/\r?\n/).map(l => l.trim()).filter(l => l && l[0] !== '#' && !l.startsWith('//')).map(l => {
      let parts;
      if (l.includes('|')) parts = l.split('|');
      else if (/^(https?:\/\/|www\.)/i.test(l) && !/\s/.test(l)) parts = [l];
      else parts = splitCSV(l);
      parts = parts.map(s => s.trim());
      const ui = parts.findIndex(p => /^(https?:\/\/|www\.)\S+$/i.test(p));
      if (ui < 0) {
        // plain game names (no link): make a web-search link so the title is still usable
        if (!/^[a-z][a-z0-9+.-]*:/i.test(l) && !/[<>{}]/.test(l) && l.length <= 80) return { title: l, url: 'https://search.brave.com/search?q=' + encodeURIComponent(l + ' game play online'), cat: 'Search' };
        return { url: l };
      }
      const rest = parts.filter((_, i) => i !== ui);
      return { title: rest[0] || '', url: parts[ui], cat: rest[1] || '' };
    });
  }
  for (const it of items) {
    const u = safeUrl(it.url);
    if (!u) { bad.push(String(it.url || '').slice(0, 60)); continue; }
    let t = String(it.title || '').trim().slice(0, 80) || titleFromUrl(u);
    let c = String(it.cat || '').trim().slice(0, 24); c = c ? c.charAt(0).toUpperCase() + c.slice(1) : 'Web';
    out.push({ t, u, c });
  }
  return { out, bad };
}

/* ---------------- toast / popup ---------------- */
function toast(msg) {
  const box = $('#toasts'); const t = div('toast', esc(msg)); box.appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 320); }, 2200);
}
const popup = $('#popup');
let popupOpen = false;
function openPopup(anchor, html) {
  popup.innerHTML = html; popup.classList.add('open'); popupOpen = true;
  const r = anchor.getBoundingClientRect(), pw = popup.offsetWidth;
  let left = Math.min(Math.max(8, r.left), innerWidth - pw - 8);
  popup.style.left = left + 'px'; popup.style.top = (r.bottom + 8) + 'px';
  anchor.classList.add('open'); popup._anchor = anchor;
}
function closePopup() {
  if (!popupOpen) return; popupOpen = false; popup.classList.remove('open');
  if (popup._anchor) popup._anchor.classList.remove('open');
}

/* ---------------- user actions ---------------- */
function recordPlay(g) {
  RECENT = [g.id].concat(RECENT.filter(x => x !== g.id)).slice(0, 60);
  PLAYS[g.id] = (PLAYS[g.id] || 0) + 1;
  store.set('recent', RECENT); store.set('plays', PLAYS);
}
function toggleFav(id) {
  if (!CAT.byId[id]) return;
  if (FAV.has(id)) { FAV.delete(id); toast('Removed from favorites'); } else { FAV.add(id); toast('Added to favorites'); }
  store.set('favs', Array.from(FAV));
  $$('[data-act="fav"][data-id="' + id + '"]').forEach(b => b.classList.toggle('on', FAV.has(id)));
  renderBM(); updateChrome();
  TABS.forEach(t => { if (t.page && t.page.refresh && t.page.favSensitive) t.page.refresh(); });
}
function randomGame(cat) {
  const pool = CAT.list.filter(g => !cat || g.cat === cat);
  const g = pool[Math.floor(Math.random() * pool.length)] || CAT.list[0];
  if (g) go(ACTIVE, 'sprout://play/' + g.id);
}

/* ============================================================
   Tabs and navigation
   ============================================================ */
const TABS = []; let ACTIVE = null; let tabSeq = 0;
const viewport = $('#viewport');

function newTab(url = 'sprout://home', activate = true) {
  const t = { id: ++tabSeq, hist: [], i: -1, title: 'New Tab', icon: 'logo', page: null, url: '', el: div('page hidden'), fresh: true };
  viewport.appendChild(t.el); TABS.push(t);
  if (activate) { ACTIVE = t; }
  go(t, url);
  if (activate) setActive(t);
  return t;
}
function closeTab(t) {
  const i = TABS.indexOf(t); if (i < 0) return;
  destroyPage(t); t.el.remove(); TABS.splice(i, 1);
  if (!TABS.length) { newTab('sprout://home'); return; }
  if (ACTIVE === t) setActive(TABS[Math.min(i, TABS.length - 1)]); else renderTabs();
}
function setActive(t) {
  ACTIVE = t;
  TABS.forEach(x => { x.el.classList.toggle('hidden', x !== t); if (x.page && x.page.setActive) x.page.setActive(x === t); });
  updateChrome(); renderTabs();
}
function destroyPage(t) { if (t.page && t.page.destroy) { try { t.page.destroy(); } catch (e) { console.error(e); } } t.page = null; }
function parseUrl(u) {
  if (u.indexOf('sprout://') === 0) {
    const rest = u.slice(9), qi = rest.indexOf('?');
    const p = qi < 0 ? rest : rest.slice(0, qi), q = qi < 0 ? '' : rest.slice(qi + 1);
    const params = {}; new URLSearchParams(q).forEach((v, k) => params[k] = v);
    const parts = p.split('/');
    return { internal: true, name: parts[0] || 'home', arg: decodeURIComponent(parts.slice(1).join('/')), params };
  }
  return { internal: false, url: u };
}
function go(t, url, push = true) {
  destroyPage(t);
  if (push) { t.hist = t.hist.slice(0, t.i + 1); t.hist.push(url); t.i = t.hist.length - 1; }
  t.url = url; t.el.innerHTML = ''; t.el.scrollTop = 0;
  t.el.className = 'page' + (t === ACTIVE ? '' : ' hidden');
  let r;
  try { r = route(t, url); } catch (e) { console.error(e); r = pageError(t, e); }
  t.page = r || {}; t.title = t.page.title || 'SproutOS'; t.icon = t.page.icon || 'logo';
  if (t === ACTIVE) { if (t.page.setActive) t.page.setActive(true); updateChrome(); flashLoad(); }
  renderTabs();
}
function replaceUrl(t, url) { t.url = url; t.hist[t.i] = url; if (t === ACTIVE) updateChrome(); }
function route(t, url) {
  const p = parseUrl(url);
  if (!p.internal) return pageLink(t, t.el, { url, title: hostOf(url) || 'Web page', host: hostOf(url) });
  switch (p.name) {
    case 'home': return pageHome(t, t.el);
    case 'search': return pageSearch(t, t.el, p.params);
    case 'games': return pageHub(t, t.el, p.params, 'all');
    case 'favorites': return pageHub(t, t.el, p.params, 'fav');
    case 'recent': return pageHub(t, t.el, p.params, 'recent');
    case 'play': return pagePlayer(t, t.el, p.arg);
    case 'import': return pageImport(t, t.el);
    case 'settings': return pageSettings(t, t.el);
    case 'about': return pageAbout(t, t.el);
    default: return pageMissing(t, t.el, url);
  }
}
function pageSearch(t, el, params) {
  const q = ((params && params.q) || '').trim(), root = div(''); el.appendChild(root);
  const enc = encodeURIComponent(q), terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  const hits = q ? CAT.list.filter(g => terms.every(w => g._s.indexOf(w) >= 0)) : [];
  const eng = [['Brave', 'https://search.brave.com/search?q=' + enc, true], ['DuckDuckGo', 'https://duckduckgo.com/?q=' + enc], ['Google', 'https://www.google.com/search?q=' + enc], ['Wikipedia', 'https://en.wikipedia.org/w/index.php?search=' + enc], ['YouTube', 'https://www.youtube.com/results?search_query=' + enc]];
  root.innerHTML = '<div class="wrap"><h2 class="sh">Search</h2><form class="sbox" data-form="search-again"><input class="inp" name="q" value="' + esc(q) + '" placeholder="Search the web or your games" autocomplete="off" aria-label="Search"><button class="btn" type="submit">Search</button></form>' +
    (q ? '<div class="card" style="padding:18px;margin:14px 0"><b style="font-size:16px">Search the web for “' + esc(q) + '”</b><p style="margin:6px 0 12px;color:var(--muted);font-weight:500">Web results open in a new browser tab, because search sites cannot be shown inside this page.</p><div class="row">' + eng.map(e => '<a class="btn' + (e[2] ? '' : ' ghost') + '" href="' + esc(e[1]) + '" target="_blank" rel="noopener noreferrer">' + (e[2] ? 'Search with Brave ↗' : e[0] + ' ↗') + '</a>').join('') + '</div></div>' +
      '<h3 class="sh">' + (hits.length ? hits.length + ' matching game' + (hits.length === 1 ? '' : 's') : 'No matching games') + '</h3>' + (hits.length ? '<div class="sgrid">' + hits.slice(0, 60).map(cardHTML).join('') + '</div>' + (hits.length > 60 ? '<p style="margin-top:12px"><button class="btn ghost" data-act="nav" data-url="sprout://games?q=' + enc + '">See all ' + hits.length + ' in Games</button></p>' : '') : '') : '<p class="onote" style="color:var(--muted)">Type something above. Matching games show here, and Brave handles the rest of the web.</p>') + '</div>';
  const f = $('form', root); if (f) f.addEventListener('submit', e => { e.preventDefault(); go(t, 'sprout://search?q=' + encodeURIComponent(f.q.value.trim())); });
  if (q) { setTimeout(() => { try { /* no auto-open: popup blockers */ } catch (e) { } }, 0); }
  return { title: q ? 'Search: ' + q : 'Search', icon: '🔍' };
}
function pageError(t, e) {
  t.el.innerHTML = '<div class="wrap"><div class="empty card"><div class="big">🥀</div><b>This page wilted</b>' + esc(e && e.message) + '<br><br><button class="btn" data-act="nav" data-url="sprout://home">Back to home</button></div></div>';
  return { title: 'Error', icon: '🥀' };
}
function pageMissing(t, el, url) {
  el.innerHTML = '<div class="wrap"><div class="empty card"><div class="big">🌱</div><b>Nothing growing here yet</b>No page called ' + esc(url) + '.<br><br><button class="btn" data-act="nav" data-url="sprout://home">Back to home</button></div></div>';
  return { title: 'Not found', icon: '🌱' };
}
function flashLoad() {
  if (SET.motion === false) return;
  const b = $('#loadbar'); b.classList.remove('run'); void b.offsetWidth; b.classList.add('run');
}
function back() { const t = ACTIVE; if (t.i > 0) { t.i--; go(t, t.hist[t.i], false); } }
function fwd() { const t = ACTIVE; if (t.i < t.hist.length - 1) { t.i++; go(t, t.hist[t.i], false); } }
function reload() { go(ACTIVE, ACTIVE.url, false); }

/* ---------------- tab strip ---------------- */
const tabsEl = $('#tabs');
function renderTabs() {
  tabsEl.innerHTML = TABS.map(t => '<div class="tab' + (t === ACTIVE ? ' active' : '') + '" data-id="' + t.id + '" draggable="true" title="' + esc(t.title) + '"><span class="ti">' +
    (t.icon === 'logo' ? '<img src="' + LOGO + '" alt="">' : esc(t.icon || '🌐')) + '</span><span class="tt">' + esc(t.title) + '</span><button class="tx" data-close="' + t.id + '" aria-label="Close tab">×</button></div>').join('');
}
let dragId = null;
tabsEl.addEventListener('click', e => {
  const x = e.target.closest('[data-close]');
  if (x) { e.stopPropagation(); const t = TABS.find(t => t.id == x.dataset.close); if (t) closeTab(t); return; }
  const tb = e.target.closest('.tab'); if (tb) { const t = TABS.find(t => t.id == tb.dataset.id); if (t && t !== ACTIVE) setActive(t); }
});
tabsEl.addEventListener('auxclick', e => { if (e.button === 1) { const tb = e.target.closest('.tab'); if (tb) { const t = TABS.find(t => t.id == tb.dataset.id); if (t) closeTab(t); } } });
tabsEl.addEventListener('dragstart', e => { const tb = e.target.closest('.tab'); if (!tb) return; dragId = +tb.dataset.id; tb.classList.add('dragging'); try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', 'tab'); } catch (er) { } });
tabsEl.addEventListener('dragend', () => { dragId = null; renderTabs(); });
tabsEl.addEventListener('dragover', e => { if (dragId == null) return; e.preventDefault(); });
tabsEl.addEventListener('drop', e => {
  if (dragId == null) return; e.preventDefault();
  const tb = e.target.closest('.tab'); if (!tb) return;
  const from = TABS.findIndex(t => t.id === dragId), to = TABS.findIndex(t => t.id == tb.dataset.id);
  if (from < 0 || to < 0 || from === to) return;
  const r = tb.getBoundingClientRect(), after = e.clientX > r.left + r.width / 2;
  const [m] = TABS.splice(from, 1); let idx = TABS.findIndex(t => t.id == tb.dataset.id); if (after) idx++;
  TABS.splice(idx, 0, m); dragId = null; renderTabs();
});
$('#newtab').addEventListener('click', () => newTab());

/* ---------------- toolbar ---------------- */
const omni = $('#omni'), sugg = $('#sugg');
function displayUrl(u) { return u; }
function updateChrome() {
  const t = ACTIVE; if (!t) return;
  if (document.activeElement !== omni) omni.value = displayUrl(t.url);
  $('#back').disabled = t.i <= 0; $('#fwd').disabled = t.i >= t.hist.length - 1;
  const p = parseUrl(t.url); const gid = p.internal && p.name === 'play' ? p.arg : null;
  const star = $('#star'); star.classList.toggle('on', !!gid && FAV.has(gid)); star.style.opacity = gid ? 1 : .45;
  star.title = gid ? (FAV.has(gid) ? 'Remove from favorites' : 'Add to favorites') : 'Open a game to favorite it';
  $('#lockico').textContent = p.internal ? '🌱' : '🔗';
  document.title = (t.title || 'SproutOS') + ' · SproutOS';
}
$('#back').addEventListener('click', back);
$('#fwd').addEventListener('click', fwd);
$('#reload').addEventListener('click', reload);
$('#home').addEventListener('click', () => go(ACTIVE, 'sprout://home'));
$('#star').addEventListener('click', () => {
  const p = parseUrl(ACTIVE.url);
  if (p.internal && p.name === 'play') toggleFav(p.arg); else toast('Open a game first, then tap the star');
});

function resolveInput(s) {
  s = s.trim();
  if (/^sprout:\/\//i.test(s)) return s;
  const u = safeUrl(s); if (u && /^https?:\/\//i.test(s)) return u;
  if (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(s) && !/\s/.test(s)) return 'https://' + s;
  return 'sprout://search?q=' + encodeURIComponent(s);
}
let suggItems = [], suggSel = -1;
function buildSugg() {
  const q = omni.value.trim().toLowerCase(); suggItems = [];
  if (!q || q.indexOf('sprout://') === 0) {
    const pages = [['🏠', 'Home', 'sprout://home'], ['🎮', 'All games', 'sprout://games'], ['⭐', 'Favorites', 'sprout://favorites'], ['🕘', 'Recently played', 'sprout://recent'], ['➕', 'Add links', 'sprout://import'], ['⚙️', 'Settings', 'sprout://settings']];
    pages.forEach(p => { if (!q || ('sprout://' + p[2].slice(9)).indexOf(q) >= 0 || p[1].toLowerCase().indexOf(q.replace('sprout://', '')) >= 0) suggItems.push({ i: p[0], c: '#6FA876', t: p[1], s: p[2], u: p[2] }); });
  } else {
    const terms = q.split(/\s+/);
    if (/^(https?:\/\/|[\w-]+(\.[\w-]+)+)/.test(q) && !/\s/.test(q)) suggItems.push({ i: '↗', c: '#5B9BD5', t: 'Go to ' + omni.value.trim(), s: 'Open link', u: resolveInput(omni.value) });
    suggItems.push({ i: '🦁', c: '#FB542B', t: 'Search Brave for “' + omni.value.trim() + '”', s: 'Web search', u: 'sprout://search?q=' + encodeURIComponent(omni.value.trim()) });
    suggItems.push({ i: '🔍', c: '#6FA876', t: 'Search games for “' + omni.value.trim() + '”', s: 'SproutOS', u: 'sprout://games?q=' + encodeURIComponent(omni.value.trim()) });
    let n = 0;
    for (const g of CAT.list) { if (terms.every(w => g._s.indexOf(w) >= 0)) { suggItems.push({ i: g.icon, c: g.c[0], t: g.title, s: g.cat, u: 'sprout://play/' + g.id }); if (++n >= 7) break; } }
  }
  suggSel = -1;
  sugg.innerHTML = suggItems.map((s, i) => '<div class="sg" data-i="' + i + '"><span class="si" style="background:' + esc(s.c) + '">' + esc(s.i) + '</span><span class="st">' + esc(s.t) + '</span><small>' + esc(s.s) + '</small></div>').join('');
  sugg.classList.toggle('open', suggItems.length > 0);
}
function closeSugg() { sugg.classList.remove('open'); }
function pickSugg(i) { const s = suggItems[i]; if (!s) return; closeSugg(); omni.blur(); go(ACTIVE, s.u); }
omni.addEventListener('focus', () => { omni.select(); buildSugg(); });
omni.addEventListener('input', buildSugg);
omni.addEventListener('blur', () => setTimeout(() => { closeSugg(); updateChrome(); }, 140));
omni.addEventListener('keydown', e => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault(); if (!suggItems.length) return;
    suggSel = (suggSel + (e.key === 'ArrowDown' ? 1 : -1) + suggItems.length) % suggItems.length;
    $$('.sg', sugg).forEach((el, i) => el.classList.toggle('sel', i === suggSel));
  } else if (e.key === 'Enter') {
    e.preventDefault();
    if (suggSel >= 0) pickSugg(suggSel); else if (omni.value.trim()) { closeSugg(); omni.blur(); go(ACTIVE, resolveInput(omni.value)); }
  } else if (e.key === 'Escape') { closeSugg(); omni.value = ACTIVE.url; omni.blur(); }
});
sugg.addEventListener('mousedown', e => { const s = e.target.closest('.sg'); if (s) { e.preventDefault(); pickSugg(+s.dataset.i); } });
$('#omnigo').addEventListener('mousedown', e => { e.preventDefault(); if (omni.value.trim()) { closeSugg(); omni.blur(); go(ACTIVE, resolveInput(omni.value)); } });

/* ---------------- bookmarks bar ---------------- */
function renderBM() {
  const bar = $('#bmbar');
  const fixed = [['🏠', 'Home', 'sprout://home', '#6FA876'], ['🎮', 'All games', 'sprout://games', '#2F5D44'], ['📼', 'Flash', 'sprout://games?cat=Flash', '#5B9BD5'], ['👾', 'Ports', 'sprout://games?cat=Ports', '#B48EE0']];
  let h = fixed.map(f => '<button class="bm" data-act="nav" data-url="' + esc(f[2]) + '"><span class="bi" style="background:' + f[3] + '">' + f[0] + '</span>' + esc(f[1]) + '</button>').join('');
  h += '<span class="bmsep"></span>';
  const favs = Array.from(FAV).map(id => CAT.byId[id]).filter(Boolean).slice(0, 14);
  h += favs.length ? favs.map(g => '<button class="bm" data-act="play" data-id="' + esc(g.id) + '"><span class="bi" style="background:' + esc(g.c[0]) + '">' + esc(g.icon) + '</span>' + esc(g.title) + '</button>').join('') : '<span class="bm hint">Tap the ★ on any game to pin it here</span>';
  bar.innerHTML = h;
}

/* ============================================================
   Shared card + virtual grid
   ============================================================ */
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function bannerStyle(g) { const h = hashStr(g.id + g.title), ang = 100 + (h % 80); return 'background:linear-gradient(' + ang + 'deg,' + esc(g.c[0]) + ',' + esc(g.c[1]) + ')'; }
function bannerInner(g) { const h = hashStr(g.id + g.title); return '<i class="bp bp' + (h % 5) + '"></i><span class="bc">' + esc(g.cat) + '</span><span class="bt">' + esc(g.title) + '</span>'; }
function cardHTML(g) {
  const fav = FAV.has(g.id), pl = PLAYS[g.id] || 0;
  const sub = g.kind === 'link' ? (g.host.indexOf('suga.run') >= 0 ? g.cat : g.cat + ' · ' + g.host) : g.cat + (pl ? ' · ' + pl + (pl === 1 ? ' play' : ' plays') : '');
  const img = (g.kind === 'link' && g.url && window.BREW_BASE && g.url.indexOf(window.BREW_BASE) === 0) ? '<img class="bnr" alt="" loading="lazy" referrerpolicy="no-referrer" src="' + esc(g.url + 'icon.webp') + '" onerror="this.remove()">' : '';
  return '<div class="gcard" data-act="play" data-id="' + esc(g.id) + '" tabindex="0" role="button" aria-label="Play ' + esc(g.title) + '">' +
    '<div class="th" style="' + bannerStyle(g) + '">' + bannerInner(g) + img + '<span class="play">▶</span></div>' +
    '<span class="fav' + (fav ? ' on' : '') + '" data-act="fav" data-id="' + esc(g.id) + '" title="Favorite" role="button" aria-label="Favorite">★</span>' +
    '<div class="info"><div class="nm">' + esc(g.title) + '</div><div class="sub">' + esc(sub) + '</div></div></div>';
}
function VGrid(host, scroller) {
  let list = [], cols = 1, cw = 0, rowH = 0, ver = 0, lastKey = '', raf = 0;
  const layer = div('layer'); host.appendChild(layer);
  function metrics() {
    const W = host.clientWidth; if (!W) return false;
    const min = SET.cardMin, gap = 16;
    cols = Math.max(1, Math.floor((W + gap) / (min + gap)));
    cw = (W - gap * (cols - 1)) / cols; rowH = cw * 10 / 16 + 66 + gap; return true;
  }
  function render(force) {
    if (!metrics()) return;
    const rows = Math.ceil(list.length / cols);
    host.style.height = Math.max(0, rows * rowH - 16) + 'px';
    const off = host.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;
    const vt = scroller.scrollTop - off, vh = scroller.clientHeight || 600;
    const first = Math.max(0, Math.floor(vt / rowH) - 1), last = Math.min(rows - 1, Math.ceil((vt + vh) / rowH) + 1);
    const key = first + '|' + last + '|' + cols + '|' + Math.round(cw) + '|' + ver;
    if (!force && key === lastKey) return; lastKey = key;
    let h = '';
    for (let i = first * cols; i < Math.min(list.length, (last + 1) * cols); i++) h += cardHTML(list[i]);
    layer.innerHTML = h;
    layer.style.transform = 'translateY(' + (first * rowH) + 'px)';
    layer.style.gridTemplateColumns = 'repeat(' + cols + ',' + cw + 'px)';
  }
  const sched = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; render(); }); };
  scroller.addEventListener('scroll', sched, { passive: true });
  const ro = new ResizeObserver(sched); ro.observe(host); ro.observe(scroller);
  return {
    update(l) { list = l; ver++; render(true); },
    redraw() { ver++; render(true); },
    count() { return list.length; },
    destroy() { scroller.removeEventListener('scroll', sched); ro.disconnect(); if (raf) cancelAnimationFrame(raf); }
  };
}
function cardRow(list) { return '<div class="hrow">' + list.map(cardHTML).join('') + '</div>'; }

/* ============================================================
   Home
   ============================================================ */
function pageHome(t, el) {
  const root = div(''); el.appendChild(root);
  function build() {
    const hr = new Date().getHours();
    const greet = hr < 5 ? 'Still up?' : hr < 12 ? 'Good morning.' : hr < 18 ? 'Good afternoon.' : 'Good evening.';
    const builtin = CAT.list;
    const total = CAT.list.length;
    const favs = Array.from(FAV).map(id => CAT.byId[id]).filter(Boolean);
    const recent = RECENT.map(id => CAT.byId[id]).filter(Boolean).slice(0, 12);
    const featured = builtin.filter(g => g.featured);
    const picks = builtin.slice().sort(() => Math.random() - .5).slice(0, 12);
    const tiles = [
      ['🎮', 'All games', 'sprout://games', PALETTE[0]], ['🎲', 'Surprise me', null, PALETTE[2]], ['📼', 'Flash', 'sprout://games?cat=Flash', PALETTE[1]],
      ['👾', 'Ports', 'sprout://games?cat=Ports', PALETTE[3]], ['⭐', 'Favorites', 'sprout://favorites', PALETTE[4]], ['➕', 'Add links', 'sprout://import', PALETTE[5]]
    ];
    let th = tiles.map(x => '<button class="tile" ' + (x[2] ? 'data-act="nav" data-url="' + x[2] + '"' : 'data-act="random"') + '><span class="ti2" style="background:linear-gradient(135deg,' + x[3][0] + ',' + x[3][1] + ')">' + x[0] + '</span><span>' + x[1] + '</span></button>').join('');
    th += favs.slice(0, 6).map(g => '<button class="tile" data-act="play" data-id="' + esc(g.id) + '"><span class="ti2" style="background:linear-gradient(135deg,' + esc(g.c[0]) + ',' + esc(g.c[1]) + ')">' + esc(g.icon) + '</span><span>' + esc(g.title) + '</span></button>').join('');
    root.innerHTML = '<div class="home"><div class="hero"><img src="' + LOGO + '" alt="SproutOS"><h1>' + greet + ' <em>Let’s play.</em></h1>' +
      '<p class="tag">' + total.toLocaleString() + ' games to play, each opens in its own tab. Add your own links any time.</p>' +
      '<form class="bigsearch" data-form="home-search"><span class="mag">🔍</span><input id="hs" autocomplete="off" placeholder="Search games or type a web address" aria-label="Search games"><button type="submit" aria-label="Search">→</button></form>' +
      '<div class="tiles">' + th + '</div>' +
      '<div class="stats"><div class="stat"><b>' + total.toLocaleString() + '</b><span>Games</span></div><div class="stat"><b>' + CAT.cats.length + '</b><span>Categories</span></div><div class="stat"><b>' + favs.length + '</b><span>Favorites</span></div><div class="stat"><b>' + Object.keys(PLAYS).length + '</b><span>Played</span></div></div></div>' +
      '<div class="body">' +
      (recent.length ? '<h2 class="sec">Jump back in <a class="more" href="#" data-act="nav" data-url="sprout://recent">See all</a></h2>' + cardRow(recent) : '') +
      (featured.length ? '<h2 class="sec">Staff picks</h2>' + cardRow(featured) : '') +
      '<h2 class="sec">Try something new <small>fresh picks every visit</small><a class="more" href="#" data-act="nav" data-url="sprout://games">Browse all ' + total.toLocaleString() + '</a></h2>' + cardRow(picks) +
      '</div></div>';
  }
  build();
  root.addEventListener('submit', e => {
    if (e.target.dataset.form !== 'home-search') return; e.preventDefault();
    const v = $('#hs', root).value.trim(); if (v) go(t, resolveInput(v));
  });
  root.addEventListener('click', e => { if (e.target.closest('a.more')) e.preventDefault(); });
  return { title: 'Home', icon: 'logo', refresh() { root.innerHTML = ''; build(); }, favSensitive: true, setActive(b) { if (b && !t.fresh) { } } };
}

/* ============================================================
   Games hub (also favorites / recent)
   ============================================================ */
function pageHub(t, el, params, scope) {
  const st = { q: params.q || '', cat: params.cat || 'All', sort: params.sort || 'featured' };
  const scopeTitle = { all: 'All games', fav: 'Favorites', recent: 'Recently played' }[scope];
  const root = div(''); el.appendChild(root);
  const rk = {}; let timer = 0, slideI = 0, active = true;
  const showExtras = () => scope === 'all' && !st.q && st.cat === 'All' && st.sort === 'featured';
  const feats = CAT.list.filter(g => g.kind === 'builtin' && g.featured).slice(0, 5);

  root.innerHTML =
    '<div class="hubhead"><div class="row"><div class="search"><i>🔍</i><input id="hq" autocomplete="off" placeholder="Search ' + CAT.list.length.toLocaleString() + ' games" value="' + esc(st.q) + '" aria-label="Search games"></div>' +
    '<select class="sel" id="hs" aria-label="Sort"><option value="featured">Featured</option><option value="az">A to Z</option><option value="za">Z to A</option><option value="new">Newest</option><option value="plays">Most played</option><option value="random">Shuffle</option></select>' +
    '<button class="btn sm" data-act="random">🎲 Surprise me</button></div><div class="chips" id="chips"></div></div>' +
    '<div class="wrap"><div id="extras"></div><div class="resultbar"><h2 id="rt"></h2><span class="pill acc" id="rc"></span></div><div class="vgrid" id="vg"></div><div id="emp"></div></div>';
  $('#hs', root).value = st.sort;
  const grid = VGrid($('#vg', root), el);

  function buildExtras() {
    const ex = $('#extras', root);
    if (!showExtras()) { ex.style.display = 'none'; ex.innerHTML = ''; clearInterval(timer); return; }
    ex.style.display = '';
    const favs = Array.from(FAV).map(id => CAT.byId[id]).filter(Boolean).slice(0, 12);
    const rec = RECENT.map(id => CAT.byId[id]).filter(Boolean).slice(0, 12);
    let h = '';
    if (feats.length) {
      h += '<div class="featured">' + feats.map((g, i) => '<div class="slide' + (i === slideI ? ' on' : '') + '" style="--bgc:linear-gradient(120deg,' + esc(g.c[1]) + ',' + esc(g.c[0]) + ')"><div class="copy"><span class="kick">Featured · ' + esc(g.cat) + '</span><h3>' + esc(g.title) + '</h3><p>' + esc(g.desc) + '</p><div class="btns"><button class="btn" data-act="play" data-id="' + esc(g.id) + '">▶ Play now</button><button class="btn ghost" data-act="random">🎲 Surprise me</button></div></div><div class="art">' + esc(g.icon) + '</div></div>').join('') +
        '<div class="dots">' + feats.map((g, i) => '<button data-slide="' + i + '" class="' + (i === slideI ? 'on' : '') + '" aria-label="Slide ' + (i + 1) + '"></button>').join('') + '</div></div>';
    }
    if (rec.length) h += '<h2 class="sec">Continue playing</h2>' + cardRow(rec);
    if (favs.length) h += '<h2 class="sec">Your favorites</h2>' + cardRow(favs);
    ex.innerHTML = h;
    clearInterval(timer);
    if (feats.length > 1) timer = setInterval(() => { if (active) showSlide((slideI + 1) % feats.length); }, 6500);
  }
  function showSlide(i) {
    slideI = i;
    $$('.featured .slide', root).forEach((s, k) => s.classList.toggle('on', k === i));
    $$('.featured .dots button', root).forEach((s, k) => s.classList.toggle('on', k === i));
  }
  function buildChips() {
    let h = '<button class="chip' + (st.cat === 'All' ? ' on' : '') + '" data-cat="All">All <small>' + CAT.list.length.toLocaleString() + '</small></button>';
    h += CAT.cats.map(c => '<button class="chip' + (st.cat === c[0] ? ' on' : '') + '" data-cat="' + esc(c[0]) + '">' + esc(c[0]) + ' <small>' + c[1].toLocaleString() + '</small></button>').join('');
    $('#chips', root).innerHTML = h;
  }
  function query() {
    let L = CAT.list;
    if (scope === 'fav') L = L.filter(g => FAV.has(g.id));
    else if (scope === 'recent') L = RECENT.map(id => CAT.byId[id]).filter(Boolean);
    if (st.cat !== 'All') L = L.filter(g => g.cat === st.cat);
    if (st.q) { const terms = st.q.toLowerCase().split(/\s+/).filter(Boolean); L = L.filter(g => terms.every(w => g._s.indexOf(w) >= 0)); }
    if (scope === 'recent' && st.sort === 'featured') return L;
    L = L.slice();
    switch (st.sort) {
      case 'az': L.sort((a, b) => a.title.localeCompare(b.title)); break;
      case 'za': L.sort((a, b) => b.title.localeCompare(a.title)); break;
      case 'new': L.sort((a, b) => b.added - a.added); break;
      case 'plays': L.sort((a, b) => (PLAYS[b.id] || 0) - (PLAYS[a.id] || 0) || a.title.localeCompare(b.title)); break;
      case 'random': L.sort((a, b) => (rk[a.id] || (rk[a.id] = Math.random())) - (rk[b.id] || (rk[b.id] = Math.random()))); break;
      default: L.sort((a, b) => (a.kind === b.kind ? 0 : a.kind === 'builtin' ? -1 : 1) || ((b.featured | 0) - (a.featured | 0)) || (a.kind === 'builtin' ? a.added - b.added : a.title.localeCompare(b.title)));
    }
    return L;
  }
  function refresh() {
    const L = query();
    $('#rt', root).textContent = st.q ? 'Results for “' + st.q + '”' : (st.cat === 'All' ? scopeTitle : st.cat + (scope === 'all' ? ' games' : ' · ' + scopeTitle));
    $('#rc', root).textContent = L.length.toLocaleString() + (L.length === 1 ? ' game' : ' games');
    grid.update(L);
    const emp = $('#emp', root);
    emp.innerHTML = L.length ? '' : '<div class="empty card"><div class="big">' + (scope === 'fav' ? '⭐' : scope === 'recent' ? '🕘' : '🔎') + '</div><b>' +
      (scope === 'fav' ? 'No favorites yet' : scope === 'recent' ? 'Nothing played yet' : 'No games match that') + '</b>' +
      (scope === 'all' ? 'Try another word or category.' : 'Tap the ★ on a game card to pin it here.') + '<br><br><button class="btn" data-act="nav" data-url="sprout://games">Browse all games</button></div>';
    buildExtras();
    const q = new URLSearchParams(); if (st.q) q.set('q', st.q); if (st.cat !== 'All') q.set('cat', st.cat); if (st.sort !== 'featured') q.set('sort', st.sort);
    const qs = q.toString(); replaceUrl(t, 'sprout://' + { all: 'games', fav: 'favorites', recent: 'recent' }[scope] + (qs ? '?' + qs : ''));
  }
  let deb = 0;
  $('#hq', root).addEventListener('input', e => { clearTimeout(deb); deb = setTimeout(() => { st.q = e.target.value.trim(); refresh(); el.scrollTop = 0; }, 90); });
  $('#hs', root).addEventListener('change', e => { st.sort = e.target.value; refresh(); });
  root.addEventListener('click', e => {
    const c = e.target.closest('[data-cat]'); if (c) { st.cat = c.dataset.cat; buildChips(); refresh(); el.scrollTop = 0; return; }
    const s = e.target.closest('[data-slide]'); if (s) showSlide(+s.dataset.slide);
  });
  buildChips(); refresh();
  return {
    title: scopeTitle, icon: scope === 'fav' ? '⭐' : scope === 'recent' ? '🕘' : '🎮', favSensitive: true,
    refresh() { buildChips(); refresh(); },
    setActive(b) { active = b; if (b) grid.redraw(); },
    destroy() { clearInterval(timer); clearTimeout(deb); grid.destroy(); }
  };
}

/* ============================================================
   Link launcher (imported links and typed addresses)
   ============================================================ */
function pageLink(t, el, o) {
  const g = o.g, url = o.url, host = o.host || hostOf(url);
  const root = div('webpage fill'); el.appendChild(root);
  function launch() {
    root.innerHTML = '<div style="margin:auto;max-width:460px;padding:24px;text-align:center">' +
      '<div class="card" style="padding:0 0 26px;overflow:hidden">' + (g ? '<div class="th lbn" style="' + bannerStyle(g) + '">' + bannerInner(g) + '</div>' : '<div class="th lbn" style="background:linear-gradient(135deg,#5B9BD5,#2B4C7E)"><span class="bt">' + esc(o.title) + '</span></div>') + '<div style="height:18px"></div>' +
      '<h2 style="margin:0 0 4px;font-size:24px;letter-spacing:-.02em">' + esc(o.title) + '</h2><p style="margin:0 0 18px;color:var(--muted);font-weight:600">' + esc(host) + '</p>' +
      '<div class="row" style="justify-content:center"><a class="btn" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">Open in a new tab ↗</a><button class="btn ghost" data-embed>Try inside SproutOS</button></div>' +
      '<p style="margin:16px 0 0;color:var(--muted);font-size:12.5px;font-weight:500">Many sites refuse to load inside other pages, and some hosts block it entirely. If the embedded view stays blank, use the new tab button.</p></div></div>';
  }
  function embed() {
    root.innerHTML = '<div class="webbar"><span>Showing <b>' + esc(host) + '</b>. If this stays blank, the site does not allow embedding.</span><span class="spacer"></span><a class="btn sm ghost" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">Open in new tab ↗</a><button class="btn sm ghost" data-back>Close</button></div>';
    const f = document.createElement('iframe'); f.className = 'webframe';
    f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-popups allow-pointer-lock allow-presentation');
    f.setAttribute('allow', 'fullscreen; gamepad; autoplay'); f.setAttribute('referrerpolicy', 'no-referrer'); f.src = url; root.appendChild(f);
  }
  root.addEventListener('click', e => {
    if (e.target.closest('[data-embed]')) embed();
    if (e.target.closest('[data-back]')) launch();
  });
  if (SET.embed) embed(); else launch();
  return { title: o.title, icon: g ? g.icon : '🔗', destroy() { root.innerHTML = ''; } };
}

/* ============================================================
   Player
   ============================================================ */
function pagePlayer(t, el, id) {
  const g = CAT.byId[id];
  if (!g) return pageMissing(t, el, 'sprout://play/' + id);
  recordPlay(g);
  const lower = !!g.lower, fmt = g.fmt || fmtN;
  const root = div('player'); el.appendChild(root); el.classList.add('noscroll');
  const bestV = SCORES[g.id];
  const lines = (g.controls || '').split(' · ').filter(Boolean);
  const similar = CAT.list.filter(x => x.cat === g.cat && x.id !== g.id && x.kind === g.kind).sort(() => Math.random() - .5).slice(0, 6);
  const isB = g.kind === 'builtin';
  root.innerHTML =
    '<div class="p-head"><div class="ptitle"><span class="pico" style="background:linear-gradient(135deg,' + esc(g.c[0]) + ',' + esc(g.c[1]) + ')">' + esc(g.icon) + '</span><div style="min-width:0"><h1>' + esc(g.title) + '</h1><span class="sub">' + esc(g.cat) + (isB ? ' · Plays offline' : ' · ' + esc(g.host)) + '</span></div></div>' +
    '<div class="tools">' + (isB ? '<span class="pill acc" id="stat" hidden></span><div class="score"><small>Score</small><b id="sc">0</b></div><div class="score"><small>Best</small><b id="bs">' + (bestV == null ? '—' : esc(fmt(bestV))) + '</b></div>' +
      '<button class="ib" id="rs" title="Restart"><svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg></button>' +
      '<button class="ib" id="snd" title="Sound">' + (SET.sound ? '🔊' : '🔇') + '</button>' : '') +
    '<button class="ib' + (FAV.has(g.id) ? ' on' : '') + '" data-act="fav" data-id="' + esc(g.id) + '" title="Favorite"><svg viewBox="0 0 24 24"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg></button>' +
    (isB ? '<button class="ib" id="th" title="Fill window"><svg viewBox="0 0 24 24"><path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3"/></svg></button>' : '') +
    '</div></div>' +
    '<div class="p-body"><div class="p-main" id="pm"></div><aside class="p-side">' +
    '<div class="card"><h3>About</h3><p>' + esc(g.desc) + '</p></div>' +
    (lines.length ? '<div class="card"><h3>How to play</h3><div class="keys">' + lines.map(l => '<div>' + esc(l) + '</div>').join('') + '</div></div>' : '') +
    (similar.length ? '<div class="card"><h3>More ' + esc(g.cat) + '</h3><div class="similar">' + similar.map(s => '<button class="sim" data-act="play" data-id="' + esc(s.id) + '"><span class="si" style="background:' + esc(s.c[0]) + '">' + esc(s.icon) + '</span>' + esc(s.title) + '</button>').join('') + '</div></div>' : '') +
    '</aside></div>';
  const main = $('#pm', root);

  if (!isB) {
    const inner = div('', ''); inner.style.cssText = 'display:flex;flex:1;min-height:0;flex-direction:column;background:var(--bg);color:var(--ink)'; main.appendChild(inner);
    const lp = pageLink(t, inner, { url: g.url, title: g.title, host: g.host, g });
    return { title: g.title, icon: g.icon, destroy() { lp.destroy(); el.classList.remove('noscroll'); } };
  }

  /* ---- built-in game runtime ---- */
  const stage = div('p-stage'); stage.tabIndex = 0; const gr = div('g-root'); stage.appendChild(gr); main.appendChild(stage);
  const scEl = $('#sc', root), bsEl = $('#bs', root), stEl = $('#stat', root);
  const cleanups = []; let dead = false, inst = null, overlay = null;
  const typing = e => { const x = e.target; return !!x && (x.tagName === 'INPUT' || x.tagName === 'TEXTAREA' || x.tagName === 'SELECT' || x.isContentEditable); };
  const ctx = {
    root: gr, stage, active: true, held: {},
    canvas(W, H) {
      const wrap = div('cv-wrap'), c = document.createElement('canvas');
      const dpr = Math.min(3, (window.devicePixelRatio || 1) * 1.5);
      c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
      const gg = c.getContext('2d'); gg.scale(dpr, dpr); wrap.appendChild(c); gr.appendChild(wrap);
      const fit = () => {
        const r = stage.getBoundingClientRect(), aw = r.width - 28, ah = r.height - 28; if (aw <= 0 || ah <= 0) return;
        const s = Math.min(aw / W, ah / H, 1.7);
        wrap.style.width = Math.floor(W * s) + 'px'; wrap.style.height = Math.floor(H * s) + 'px';
      };
      const ro = new ResizeObserver(fit); ro.observe(stage); cleanups.push(() => ro.disconnect()); fit();
      return { c, g: gg, W, H, wrap, pt(e) { const r = c.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; } };
    },
    loop(fn) {
      let last = performance.now(), idv = 0;
      const f = now => { idv = requestAnimationFrame(f); if (dead || !ctx.active) { last = now; return; } const dt = Math.min(.05, (now - last) / 1000); last = now; fn(dt); };
      idv = requestAnimationFrame(f); cleanups.push(() => cancelAnimationFrame(idv));
    },
    on(target, type, fn, opt) {
      const h = e => {
        if (dead || !ctx.active) return;
        if (/^key/.test(type)) { if (typing(e) && !stage.contains(e.target)) return; if (e.ctrlKey || e.metaKey || e.altKey) return; }
        fn(e);
      };
      target.addEventListener(type, h, opt); cleanups.push(() => target.removeEventListener(type, h, opt));
    },
    timer(fn, ms) { const i = setInterval(() => { if (!dead && ctx.active) fn(); }, ms); cleanups.push(() => clearInterval(i)); return i; },
    after(fn, ms) { const i = setTimeout(() => { if (!dead) fn(); }, ms); cleanups.push(() => clearTimeout(i)); return i; },
    score(n) { scEl.textContent = fmt(n); },
    status(s) { if (s) { stEl.hidden = false; stEl.textContent = s; } else stEl.hidden = true; },
    best() { return SCORES[g.id]; },
    commit(n) {
      const prev = SCORES[g.id];
      if (prev == null || (lower ? n < prev : n > prev)) { SCORES[g.id] = n; store.set('scores', SCORES); bsEl.textContent = fmt(n); return true; }
      return false;
    },
    hideOverlay() { if (overlay) { overlay.remove(); overlay = null; } },
    over(n, title, text, icon) {
      ctx.hideOverlay();
      let nb = '';
      if (n != null) { const prev = SCORES[g.id]; const better = ctx.commit(n); if (better && prev != null) nb = '<div class="nb">New best!</div>'; }
      overlay = div('ov', '<div class="box"><div class="e">' + esc(icon || '🌱') + '</div><h2>' + esc(title || 'Game over') + '</h2><p>' + esc(text || '') + '</p>' +
        (n != null ? '<div class="big">' + esc(fmt(n)) + '</div>' : '') + nb + '<div class="btns"><button class="btn" data-r>Play again</button><button class="btn ghost" data-m>More games</button></div></div>');
      overlay.querySelector('[data-r]').addEventListener('click', () => { ctx.hideOverlay(); if (inst && inst.restart) inst.restart(); stage.focus({ preventScroll: true }); });
      overlay.querySelector('[data-m]').addEventListener('click', () => go(t, 'sprout://games?cat=' + encodeURIComponent(g.cat)));
      stage.appendChild(overlay); const b = overlay.querySelector('[data-r]'); if (b) b.focus({ preventScroll: true });
    },
    beep, swipe(target, fn) {
      let sx = 0, sy = 0, st = 0, on = false;
      target.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; st = performance.now(); on = true; });
      target.addEventListener('pointerup', e => {
        if (!on) return; on = false; const dx = e.clientX - sx, dy = e.clientY - sy, ax = Math.abs(dx), ay = Math.abs(dy);
        if (Math.max(ax, ay) < 24 || performance.now() - st > 700) return;
        fn(ax > ay ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
      });
    },
    store: { get(k, d) { return store.get('g.' + g.id + '.' + k, d); }, set(k, v) { store.set('g.' + g.id + '.' + k, v); } },
    focus() { stage.focus({ preventScroll: true }); }
  };
  const NAV = ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '];
  const kd = e => {
    if (dead || !ctx.active || window.__sproutBlock) return; if (typing(e) && !stage.contains(e.target)) return; if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase(); ctx.held[k] = 1;
    if (NAV.indexOf(k) >= 0 && !typing(e)) e.preventDefault();
  };
  const ku = e => { delete ctx.held[e.key.toLowerCase()]; };
  const clearHeld = () => { Object.keys(ctx.held).forEach(k => delete ctx.held[k]); };
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); window.addEventListener('blur', clearHeld);
  cleanups.push(() => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('blur', clearHeld); });

  $('#rs', root).addEventListener('click', () => { ctx.hideOverlay(); if (inst && inst.restart) inst.restart(); stage.focus({ preventScroll: true }); });
  $('#snd', root).addEventListener('click', e => { SET.sound = !SET.sound; saveSettings(); e.currentTarget.textContent = SET.sound ? '🔊' : '🔇'; if (SET.sound) beep(660, .08); });
  const exitTheater = () => { main.classList.remove('theater'); if (document.fullscreenElement) { try { document.exitFullscreen(); } catch (e) { } } };
  $('#th', root).addEventListener('click', () => {
    if (main.classList.contains('theater')) { exitTheater(); return; }
    main.classList.add('theater'); try { const p = main.requestFullscreen && main.requestFullscreen(); if (p && p.catch) p.catch(() => { }); } catch (e) { }
  });
  const onFs = () => { if (!document.fullscreenElement) main.classList.remove('theater'); };
  document.addEventListener('fullscreenchange', onFs); cleanups.push(() => document.removeEventListener('fullscreenchange', onFs));
  const onEsc = e => { if (e.key === 'Escape' && main.classList.contains('theater')) exitTheater(); };
  window.addEventListener('keydown', onEsc); cleanups.push(() => window.removeEventListener('keydown', onEsc));

  try { inst = g.mount(gr, ctx) || {}; }
  catch (err) {
    console.error(err);
    stage.appendChild(div('ov', '<div class="box"><div class="e">🥀</div><h2>This game wilted</h2><p>' + esc(err && err.message) + '</p><div class="btns"><button class="btn" data-act="nav" data-url="sprout://games">Back to games</button></div></div>'));
  }
  setTimeout(() => { if (!dead && !stage.contains(document.activeElement)) stage.focus({ preventScroll: true }); }, 60);
  return {
    title: g.title, icon: g.icon,
    setActive(b) { ctx.active = b; if (!b) clearHeld(); else setTimeout(() => { if (!dead && document.activeElement === document.body) stage.focus({ preventScroll: true }); }, 20); },
    destroy() { dead = true; cleanups.forEach(f => { try { f(); } catch (e) { } }); try { inst && inst.destroy && inst.destroy(); } catch (e) { } if (document.fullscreenElement) { try { document.exitFullscreen(); } catch (e) { } } el.classList.remove('noscroll'); }
  };
}

/* ============================================================
   Import page
   ============================================================ */
function pageImport(t, el) {
  const root = div('wrap'); el.appendChild(root);
  let filter = '';
  function listHTML() {
    const q = filter.toLowerCase();
    const rows = []; let n = 0;
    for (let i = 0; i < LINKS.length && n < 120; i++) { const l = LINKS[i]; if (!q || (l.t + ' ' + l.u + ' ' + l.c).toLowerCase().indexOf(q) >= 0) { rows.push('<div class="linkrow"><span class="lt">' + esc(l.t) + '</span><span class="lu">' + esc(l.u) + '</span><span class="pill">' + esc(l.c) + '</span><button data-del="' + i + '" title="Remove" aria-label="Remove">✕</button></div>'); n++; } }
    return rows.join('') || '<div class="empty" style="padding:24px">No imported links yet.</div>';
  }
  function build(msg) {
    root.innerHTML = '<h2 class="sec" style="margin-top:6px">Add game links <small>' + LINKS.length.toLocaleString() + ' imported by you</small></h2>' +
      (msg ? '<div class="msg' + (msg.err ? ' err' : '') + '" style="margin-bottom:14px">' + esc(msg.text) + '</div>' : '') +
      '<div class="two"><div class="card panel"><h3>Paste a list</h3><p>One link per line. Use <code>Title | https://link | Category</code>, a CSV row, a bare link, or a JSON array. Thousands at once is fine. Only http and https links are accepted. A line with just a game name becomes a web-search link, so you can paste a plain list of titles.</p>' +
      '<textarea id="ta" spellcheck="false" placeholder="Pixel Quest | https://example.com/pixel-quest | Arcade&#10;https://example.com/another-game&#10;[{&quot;title&quot;:&quot;Word Garden&quot;,&quot;url&quot;:&quot;https://example.com/wg&quot;,&quot;cat&quot;:&quot;Word&quot;}]"></textarea>' +
      '<div class="row"><button class="btn" id="imp">Import links</button><label class="btn ghost" style="cursor:pointer">Choose a file<input type="file" id="fi" accept=".txt,.csv,.json,.tsv,text/*,application/json" hidden></label><span class="spacer"></span><span id="pv" style="color:var(--muted);font-size:13px;font-weight:700"></span></div></div>' +
      '<div class="card panel"><h3>Your links</h3><p>Imported links open from the game page in their own tab. Remove any you no longer want.</p>' +
      '<div class="row"><input id="lf" class="sel" style="flex:1;min-width:120px" placeholder="Filter your links" value="' + esc(filter) + '"><button class="btn sm ghost" id="exp">Copy as JSON</button><button class="btn sm danger" id="clr">Remove all</button></div>' +
      '<div class="linklist" id="ll">' + listHTML() + '</div><p>' + (LINKS.length > 120 ? 'Showing the first 120 matches. Use the filter to find the rest.' : '') + '</p></div></div>';
    const ta = $('#ta', root);
    ta.addEventListener('input', () => { const r = parseLinks(ta.value); $('#pv', root).textContent = ta.value.trim() ? r.out.length.toLocaleString() + ' valid' + (r.bad.length ? ' · ' + r.bad.length + ' skipped' : '') : ''; });
    $('#imp', root).addEventListener('click', () => doImport(ta.value));
    $('#fi', root).addEventListener('change', e => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      if (f.size > 8e6) { build({ err: 1, text: 'That file is over 8 MB. Split it into smaller files.' }); return; }
      const fr = new FileReader(); fr.onload = () => doImport(String(fr.result || '')); fr.onerror = () => build({ err: 1, text: 'Could not read that file.' }); fr.readAsText(f);
    });
    $('#lf', root).addEventListener('input', e => { filter = e.target.value; $('#ll', root).innerHTML = listHTML(); });
    $('#ll', root).addEventListener('click', e => { const b = e.target.closest('[data-del]'); if (!b) return; LINKS.splice(+b.dataset.del, 1); persistLinks(); build({ text: 'Link removed.' }); });
    $('#exp', root).addEventListener('click', () => {
      const j = JSON.stringify(LINKS.map(l => ({ title: l.t, url: l.u, cat: l.c })), null, 1);
      try { navigator.clipboard.writeText(j).then(() => toast('Copied ' + LINKS.length + ' links'), () => fallbackCopy(j)); } catch (er) { fallbackCopy(j); }
    });
    $('#clr', root).addEventListener('click', e => {
      const b = e.currentTarget; if (b.dataset.sure) { LINKS = []; persistLinks(); build({ text: 'All imported links removed.' }); } else { b.dataset.sure = 1; b.textContent = 'Click again to confirm'; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = 'Remove all'; } }, 3000); }
    });
  }
  function fallbackCopy(j) { const ta = $('#ta', root); ta.value = j; ta.select(); toast('Select and copy the JSON in the box'); }
  function doImport(text) {
    const { out, bad } = parseLinks(text);
    if (!out.length) { build({ err: 1, text: bad.length ? 'No valid links found. ' + bad.length + ' lines were skipped (links must start with http:// or https://).' : 'Paste some links first.' }); return; }
    const have = new Set(LINKS.map(l => l.u)); let added = 0, dup = 0; const base = Date.now() % 1e9;
    for (const l of out) {
      if (have.has(l.u)) { dup++; continue; }
      if (LINKS.length >= 20000) break;
      have.add(l.u); LINKS.push({ t: l.t, u: l.u, c: l.c, a: base + added }); added++;
    }
    persistLinks();
    build({ text: 'Added ' + added.toLocaleString() + ' game' + (added === 1 ? '' : 's') + (dup ? ', ' + dup + ' duplicates skipped' : '') + (bad.length ? ', ' + bad.length + ' invalid skipped' : '') + '.' });
    toast('Imported ' + added.toLocaleString() + ' links');
  }
  build();
  return { title: 'Add links', icon: '➕' };
}
function persistLinks() { store.set('links', LINKS); rebuild(); refreshViews(); }
function refreshViews() { TABS.forEach(t => { if (t.page && t.page.refresh) t.page.refresh(); }); }

/* ============================================================
   Settings and About
   ============================================================ */
function pageSettings(t, el) {
  const root = div('wrap'); el.appendChild(root);
  const THEMES = [['sprout', 'Sprout', '#F5F5F0', '#2F5D44'], ['moss', 'Moss', '#0E1712', '#7BC48A'], ['dusk', 'Dusk', '#0F1020', '#A99BFF'], ['sunrise', 'Sunrise', '#FBF3E6', '#C4572B']];
  function sw(on, key) { return '<button class="switch' + (on ? ' on' : '') + '" data-sw="' + key + '" role="switch" aria-checked="' + on + '"></button>'; }
  function build() {
    root.innerHTML = '<h2 class="sec" style="margin-top:6px">Settings</h2><div class="card panel" style="max-width:820px;gap:0">' +
      '<div class="setrow"><div class="sl"><b>Theme</b><span>Pick the look of the whole browser.</span></div></div>' +
      '<div class="themes" style="padding:4px 0 14px">' + THEMES.map(x => '<button class="theme' + (SET.theme === x[0] ? ' on' : '') + '" data-theme="' + x[0] + '"><i style="background:linear-gradient(135deg,' + x[2] + ' 55%,' + x[3] + ' 55%)"></i><span>' + x[1] + '</span></button>').join('') + '</div>' +
      '<div class="setrow"><div class="sl"><b>Card size</b><span>How big the game tiles are.</span></div><input type="range" min="150" max="280" step="10" id="cs" value="' + SET.cardMin + '" aria-label="Card size"></div>' +
      '<div class="setrow"><div class="sl"><b>Sound effects</b><span>Beeps and blips inside games.</span></div>' + sw(SET.sound, 'sound') + '</div>' +
      '<div class="setrow"><div class="sl"><b>Animations</b><span>Turn off for a calmer, faster feel.</span></div>' + sw(SET.motion, 'motion') + '</div>' +
      '<div class="setrow"><div class="sl"><b>Embed links inside SproutOS</b><span>Loads imported links in a frame. Many sites and hosts block this, so it is off by default.</span></div>' + sw(SET.embed, 'embed') + '</div>' +
      '<div class="setrow"><div class="sl"><b>Reset my data</b><span>Clears favorites, scores, history and imported links in this browser.</span></div><button class="btn sm danger" id="rst">Reset</button></div></div>';
  }
  build();
  root.addEventListener('click', e => {
    const th = e.target.closest('[data-theme]'); if (th) { SET.theme = th.dataset.theme; saveSettings(); build(); return; }
    const s = e.target.closest('[data-sw]'); if (s) { SET[s.dataset.sw] = !SET[s.dataset.sw]; saveSettings(); build(); return; }
    const r = e.target.closest('#rst'); if (r) {
      if (r.dataset.sure) { FAV = new Set(); RECENT = []; PLAYS = {}; SCORES = {}; LINKS = []; ['favs', 'recent', 'plays', 'scores', 'links'].forEach(k => store.set(k, k === 'plays' || k === 'scores' ? {} : [])); rebuild(); renderBM(); refreshViews(); toast('Data reset'); r.textContent = 'Reset'; delete r.dataset.sure; }
      else { r.dataset.sure = 1; r.textContent = 'Click again to confirm'; setTimeout(() => { if (r.isConnected) { delete r.dataset.sure; r.textContent = 'Reset'; } }, 3000); }
    }
  });
  root.addEventListener('input', e => { if (e.target.id === 'cs') { SET.cardMin = +e.target.value; saveSettings(); refreshViews(); } });
  return { title: 'Settings', icon: '⚙️' };
}
function pageAbout(t, el) {
  el.innerHTML = '<div class="wrap about"><img src="' + LOGO + '" alt="SproutOS logo"><h1>Sprout<span style="color:var(--accent2)">OS</span></h1><p style="color:var(--muted);font-weight:600;margin:0">A tiny browser that grows on you. Version 1.0</p>' +
    '<div class="kgrid"><div><span class="kbd">Alt T</span> New tab</div><div><span class="kbd">Alt W</span> Close tab</div><div><span class="kbd">Alt L</span> Focus address bar</div><div><span class="kbd">Alt R</span> Reload</div><div><span class="kbd">Alt ←</span> Back</div><div><span class="kbd">Alt →</span> Forward</div><div><span class="kbd">Alt 1-9</span> Jump to tab</div><div><span class="kbd">/</span> Search games</div><div><span class="kbd">Esc</span> Leave fill-window mode</div></div></div>';
  return { title: 'About SproutOS', icon: 'logo' };
}

/* ============================================================
   Launcher, menu, global events
   ============================================================ */
$('#launch').addEventListener('click', e => {
  e.stopPropagation(); if (popupOpen && popup._anchor === e.currentTarget) { closePopup(); return; } closePopup();
  const items = [['🏠', 'Home', 'sprout://home'], ['🎮', 'Games', 'sprout://games'], ['⭐', 'Favorites', 'sprout://favorites'], ['🕘', 'Recent', 'sprout://recent'], ['➕', 'Add links', 'sprout://import'], ['⚙️', 'Settings', 'sprout://settings']];
  openPopup(e.currentTarget, '<div class="phead"><img src="' + LOGO + '" alt=""><div>SproutOS<small>' + CAT.list.length.toLocaleString() + ' games · ' + FAV.size + ' favorites</small></div></div><div class="pgrid">' +
    items.map(i => '<button class="pitem" data-act="nav" data-url="' + i[2] + '"><span class="pi">' + i[0] + '</span>' + i[1] + '</button>').join('') + '</div>' +
    '<div style="margin-top:8px"><button class="prow" data-act="random">🎲 Surprise me</button><button class="prow" data-act="nav" data-url="sprout://about">🌱 About SproutOS</button></div>');
});
$('#menu').addEventListener('click', e => {
  e.stopPropagation(); if (popupOpen && popup._anchor === e.currentTarget) { closePopup(); return; } closePopup();
  openPopup(e.currentTarget, '<button class="prow" data-act="newtab">➕ New tab <kbd>Alt T</kbd></button><button class="prow" data-act="closetab">✕ Close tab <kbd>Alt W</kbd></button>' +
    '<button class="prow" data-act="theme">🌗 Switch light or dark</button><button class="prow" data-act="nav" data-url="sprout://import">🔗 Add game links</button><button class="prow" data-act="nav" data-url="sprout://settings">⚙️ Settings</button><button class="prow" data-act="nav" data-url="sprout://about">⌨️ Shortcuts and about</button>');
  const r = popup.getBoundingClientRect(); popup.style.left = Math.max(8, innerWidth - r.width - 12) + 'px';
});

function act(a, el, e) {
  switch (a) {
    case 'play': go(ACTIVE, 'sprout://play/' + el.dataset.id); break;
    case 'fav': e.stopPropagation(); toggleFav(el.dataset.id); break;
    case 'nav': if (e.metaKey || e.ctrlKey || e.button === 1) newTab(el.dataset.url); else go(ACTIVE, el.dataset.url); break;
    case 'random': randomGame(); break;
    case 'newtab': newTab(); break;
    case 'closetab': closeTab(ACTIVE); break;
    case 'theme': SET.theme = (SET.theme === 'sprout' || SET.theme === 'sunrise') ? 'moss' : 'sprout'; saveSettings(); break;
  }
}
document.addEventListener('click', e => {
  const a = e.target.closest('[data-act]');
  if (a) { if (a.tagName === 'A') e.preventDefault(); act(a.dataset.act, a, e); if (popupOpen && popup.contains(a)) closePopup(); return; }
  if (popupOpen && !popup.contains(e.target)) closePopup();
});
document.addEventListener('keydown', e => {
  if (window.__sproutBlock) return;
  if (e.key === 'Enter' || e.key === ' ') {
    const c = e.target.closest && e.target.closest('.gcard'); if (c && e.target === c) { e.preventDefault(); act('play', c, e); return; }
  }
  if (e.altKey && !e.ctrlKey && !e.metaKey) {
    const c = e.code;
    if (c === 'KeyT') { e.preventDefault(); newTab(); }
    else if (c === 'KeyW') { e.preventDefault(); closeTab(ACTIVE); }
    else if (c === 'KeyL') { e.preventDefault(); omni.focus(); }
    else if (c === 'KeyR') { e.preventDefault(); reload(); }
    else if (c === 'ArrowLeft') { e.preventDefault(); back(); }
    else if (c === 'ArrowRight') { e.preventDefault(); fwd(); }
    else if (/^Digit[1-9]$/.test(c)) { const t = TABS[+c.slice(5) - 1]; if (t) { e.preventDefault(); setActive(t); } }
    return;
  }
  if (e.key === 'Escape') { closePopup(); closeSugg(); }
  const tg = e.target; const inField = tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT' || tg.isContentEditable);
  if (e.key === '/' && !inField && !e.ctrlKey && !e.metaKey) {
    const p = parseUrl(ACTIVE.url); if (p.internal && p.name === 'play') return;
    e.preventDefault(); const q = $('#hq', ACTIVE.el) || $('#hs', ACTIVE.el); if (q && q.tagName === 'INPUT') q.focus(); else omni.focus();
  }
});
function tickClock() { const d = new Date(); $('#clock').textContent = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); }

/* ---------------- boot ---------------- */
function boot() {
  $$('img[data-logo]').forEach(i => i.src = LOGO);
  const fav = document.createElement('link'); fav.rel = 'icon'; fav.href = LOGO; document.head.appendChild(fav);
  applySettings(); renderBM(); tickClock(); setInterval(tickClock, 20000);
  const map = { games: 'sprout://games', favorites: 'sprout://favorites', recent: 'sprout://recent', import: 'sprout://import', settings: 'sprout://settings', about: 'sprout://about' };
  const hv = (location.hash || '').replace('#', '');
  newTab(map[hv] || 'sprout://home');
  setTimeout(() => { $('#splash').classList.add('gone'); }, SET.motion ? 1300 : 100);
}
window.SproutOS = {
  sound(v) { if (v === undefined) return SET.sound; SET.sound = !!v; saveSettings(); return SET.sound; },
  embed(v) { if (v === undefined) return SET.embed; SET.embed = !!v; saveSettings(); return SET.embed; },
  clearHistory() { RECENT = []; PLAYS = {}; store.set('recent', RECENT); store.set('plays', PLAYS); refreshViews(); },
  catalog: CAT,
  bench(n) {
    TEMP = []; for (let i = 0; i < n; i++) TEMP.push(linkEntry({ t: 'Benchmark game ' + (i + 1), u: 'https://example.invalid/g/' + i, c: ['Bench A', 'Bench B', 'Bench C'][i % 3], a: i }, i)); rebuild(); refreshViews(); return CAT.list.length;
  },
  clearBench() { TEMP = []; rebuild(); refreshViews(); return CAT.list.length; },
  parseLinks,
  open(u) { go(ACTIVE, u); }
};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
