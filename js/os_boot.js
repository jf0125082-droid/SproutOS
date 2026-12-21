/* ============================================================
   SproutOS — boot: DOM, setup wizard, lock screen, desktop,
   dock, start menu, calendar, power
   ============================================================ */
(function () {
'use strict';
const OS = window.OS, { $, $$, esc, el } = OS;
const A = OS.apps;

/* The browser shell is built into #win by shell.js; park it off-screen
   (measurable, invisible) until the Browser window adopts it. */
const hold = el('div'); hold.id = 'oshold';
const w0 = document.getElementById('win');
if (w0) { w0.classList.add('inwin'); hold.appendChild(w0); }
document.body.appendChild(hold);

const DEFAULT_DESK = ['files', 'browser', 'code', 'terminal', 'games', 'store', 'settings'];
const allApps = () => DEFAULT_DESK.concat(OS.S.installed.filter(i => OS.apps[i]));
OS.allApps = allApps;

/* ---------------- DOM skeleton ---------------- */
function build() {
  const os = el('div'); os.id = 'os';
  os.innerHTML =
    '<div id="wall"></div><canvas id="snow"></canvas>' +
    '<div id="desk"><div id="dicons"></div><div id="wins"></div></div>' +
    '<div id="dockwrap"><div id="lights"></div><div id="dock"></div></div>' +
    '<div id="startmenu" hidden></div><div id="calpop" hidden></div>' +
    '<div id="lock" hidden></div><div id="wiz" hidden></div><div id="offscr" hidden></div>' +
    '<div id="omodals"></div><div id="otoasts"></div>';
  document.body.appendChild(os); return os;
}

/* ============================================================
   Wizard
   ============================================================ */
const STEPS = ['language', 'theme', 'yours', 'wallpaper', 'cursor', 'time', 'account', 'done'];
const TITLES = { language: ['langT', 'langS'], theme: ['themeT', 'themeS'], yours: ['yoursT', 'yoursS'], wallpaper: ['wallT', 'wallS'], cursor: ['curT', 'curS'], time: ['timeT', 'timeS'], account: ['accT', 'accS'], done: ['allT', 'allS'] };
function wizard(rerun) {
  const wiz = $('#wiz'); const os = $('#os');
  os.classList.add('is-wiz'); wiz.hidden = false; $('#lock').hidden = true;
  let i = 0, ctl = null, anim = 'fwd';
  function render() {
    const id = STEPS[i], T = TITLES[id];
    wiz.innerHTML = '<div class="wcard w-' + id + '" role="dialog" aria-label="SproutOS setup"><div class="whead"><span class="brandlogo wlogo"><img src="logo.png" alt=""></span><b>SproutOS</b><span class="wdots">' + STEPS.map((s, k) => '<i class="' + (k === i ? 'on' : '') + '"></i>').join('') + '</span></div><h2>' + esc(OS.t(T[0])) + '</h2><p class="wsub">' + esc(OS.t(T[1])) + '</p><div class="wbody"></div><div class="wfoot">' + (i > 0 ? '<button class="obtn" data-a="back">' + esc(OS.t('back')) + '</button>' : '<span></span>') + '<button class="obtn pri" data-a="next">' + esc(i === STEPS.length - 1 ? OS.t('finish') : OS.t('next')) + '</button></div></div>';
    const wc = $('.wcard', wiz); if (anim) { wc.classList.add('a-' + anim); anim = null; }
    const body = $('.wbody', wiz); const host = { mode: 'wizard', rerender: render };
    ctl = null;
    if (id === 'done') {
      const u = OS.S.user;
      const cols = ['#e74c3c', '#f1c40f', '#2ecc71', '#3498db', '#9b59b6', '#ff8c42', '#1abc9c'];
      let cf = ''; for (let k = 0; k < 44; k++) { const a = Math.random() * Math.PI * 2, d = 90 + Math.random() * 190; cf += '<i style="--dx:' + Math.round(Math.cos(a) * d) + 'px;--dy:' + Math.round(Math.sin(a) * d - 40) + 'px;--r:' + Math.round(Math.random() * 720 - 360) + 'deg;background:' + cols[k % cols.length] + ';animation-delay:' + (Math.random() * .25).toFixed(2) + 's"></i>'; }
      body.innerHTML = '<div class="wdone"><div class="wconf">' + cf + '</div><div class="wpop">' + OS.avatarHTML(u, 84) + '</div><h3>' + esc(OS.t('welcome')) + ', ' + esc(u.name || '') + '!</h3><p class="wsub" style="margin:0">Press the button for a quick tour of your new desktop.</p></div>';
    } else ctl = OS.panels[id](body, host);
    const nx = $('[data-a=next]', wiz); setTimeout(() => nx && id !== 'account' && nx.focus(), 30);
  }
  async function next() {
    const id = STEPS[i];
    if (id === 'account' && ctl) { const e = await ctl.commit(); if (e) { const er = $('#aerr', wiz); if (er) { er.textContent = e; } return; } }
    if (i === STEPS.length - 1) { finish(); return; }
    i++; anim = 'fwd'; render();
  }
  function finish() {
    OS.S.setup = true; OS.save(); wiz.hidden = true; wiz.innerHTML = ''; os.classList.remove('is-wiz');
    if (rerun) { OS.toast(OS.t('saved')); } else { desktopIn(true); setTimeout(() => OS.tour && OS.tour(), 1500); }
    OS.emit('apps');
  }
  wiz.onclick = e => { const b = e.target.closest('[data-a]'); if (!b || b.tagName !== 'BUTTON') return; if (b.dataset.a === 'next') next(); else if (b.dataset.a === 'back') { if (i > 0) { i--; anim = 'back'; render(); } } };
  wiz.onkeydown = e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT' && !e.target.closest('.wdone')) { e.preventDefault(); next(); } };
  render();
}
OS.runSetup = () => { OS.WM.closeAll(); wizard(true); };

/* ============================================================
   Clock helpers
   ============================================================ */
function tickClocks() {
  const d = new Date();
  const c = $('#dclock'); if (c) c.innerHTML = '<b>' + esc(OS.fmtTime(d)) + '</b><small>' + esc(OS.fmtDate(d)) + '</small>';
  const l = $('#lock'); if (l && !l.hidden) { const lt = $('.lk-time', l), ld = $('.lk-date', l); if (lt) lt.textContent = OS.fmtTime(d); if (ld) ld.textContent = OS.fmtDate(d, true); }
}

/* ============================================================
   Lock screen
   ============================================================ */
function lock(msg) {
  const L = $('#lock'), u = OS.S.user, os = $('#os');
  os.classList.add('is-locked'); L.hidden = false; closeMenus();
  const type = OS.pwType(), hasPw = type !== 'none';
  const form = type === 'pat' ? '<div class="opadbox lk-pad"></div><p class="oerr"></p>'
    : hasPw ? '<form class="lk-f"><input class="oinp" type="password"' + (type === 'pin' ? ' inputmode="numeric" maxlength="8"' : '') + ' placeholder="' + esc(OS.t(type === 'pin' ? 'pin' : 'pw')) + '" autocomplete="current-password" aria-label="' + esc(OS.t(type === 'pin' ? 'pin' : 'pw')) + '"><button class="obtn pri" type="submit">' + esc(OS.t('unlock')) + '</button></form><p class="oerr"></p>'
    : '<form class="lk-f"><button class="obtn pri" type="submit">' + esc(OS.t('unlock')) + '</button></form>';
  L.innerHTML = '<div class="lk-time"></div><div class="lk-date"></div><div class="lk-card">' + OS.avatarHTML(u, 96) + '<h2>' + esc(u.name || '') + '</h2>' + form + '</div>' +
    '<div class="lk-foot">' + (hasPw ? '<button class="obtn" data-a="forgot">Forgot ' + (type === 'pin' ? 'PIN' : type === 'pat' ? 'pattern' : 'password') + '?</button>' : '') + '<button class="obtn" data-a="off">' + OS.ico.power + esc(OS.t('shutdown')) + '</button></div>';
  tickClocks();
  const f = $('.lk-f', L), inp = $('input', L), er = $('.oerr', L), card = $('.lk-card', L);
  if (msg && er) er.textContent = msg;
  const shake = () => { card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake'); };
  if (type === 'pat') {
    const pad = OS.patternPad($('.lk-pad', L), async sec => { if (await OS.checkPw(sec)) { pad.flash(true); setTimeout(unlock, 250); } else { er.textContent = OS.t('wrongPw'); shake(); pad.flash(false); } });
  } else f.onsubmit = async e => {
    e.preventDefault();
    if (hasPw && !(await OS.checkPw(inp.value))) { er.textContent = OS.t('wrongPw'); inp.value = ''; shake(); inp.focus(); return; }
    unlock();
  };
  $('[data-a=off]', L).onclick = () => power();
  const fg = $('[data-a=forgot]', L);
  if (fg) fg.onclick = async () => {
    const r = await OS.modal({ title: 'Reset your sign-in', body: '<p class="omp">SproutOS keeps everything on this device, so the sign-in can be reset without the old one. Choose what happens to your data.</p>', buttons: [{ label: 'Cancel', value: null }, { label: 'Erase everything', danger: true, value: 'erase' }, { label: 'Remove sign-in, keep data', primary: true, value: 'keep' }], cancelValue: null });
    if (r === 'keep') { OS.S.user.pw = null; OS.save(); unlock(); OS.toast && OS.toast('Sign-in removed. Set a new one in Settings → Accounts.'); }
    else if (r === 'erase' && await OS.confirm('Erase everything?', 'This deletes your files, settings, favorites and imported games on this device, then starts setup again.', 'Erase', true)) OS.factoryReset();
  };
  setTimeout(() => { const t = inp || $('.pri', L); if (t) t.focus(); }, 60);
}
OS.lock = () => lock();
function unlock() {
  const L = $('#lock'); L.classList.add('out');
  setTimeout(() => { L.hidden = true; L.classList.remove('out'); L.innerHTML = ''; $('#os').classList.remove('is-locked'); }, 260);
  desktopIn();
}

/* ============================================================
   Power
   ============================================================ */
function power() {
  try { if (OS.S.prefs.shieldClear && window.SproutOS && SproutOS.clearHistory) SproutOS.clearHistory(); } catch (e) { }
  closeMenus(); OS.WM.closeAll();
  const o = $('#offscr'), os = $('#os'); os.classList.remove('is-locked');
  o.hidden = false; o.innerHTML = '<button class="obtn pri" data-a="on">' + OS.ico.power + esc(OS.t('poweron')) + '</button>';
  $('#lock').hidden = true;
  o.querySelector('button').onclick = () => {
    o.innerHTML = '<div class="bootlogo"><span class="brandlogo"><img src="logo.png" alt=""></span><h1>Sprout<b>OS</b></h1><div class="bar"><i></i></div></div>';
    setTimeout(() => { o.hidden = true; o.innerHTML = ''; lock(); }, 1400);
  };
}

/* ============================================================
   Desktop: icons, dock, start, calendar
   ============================================================ */
let deskShown = false;
function desktopIn(intro) {
  deskShown = true; renderDesk(); renderDock();
  if (intro) { const os = $('#os'); os.classList.add('intro'); $$('.dicon', os).forEach((d, k) => d.style.setProperty('--i', k)); setTimeout(() => os.classList.remove('intro'), 2200); }
}
function open(id, args) { closeMenus(); OS.launch(id, args); }

function renderDesk() {
  const box = $('#dicons');
  box.innerHTML = allApps().map(id => '<button class="dicon" data-id="' + id + '" aria-label="' + esc(OS.t(id)) + '">' + OS.tile(id, OS.S.prefs.icons) + '<span>' + esc(OS.t(id)) + '</span></button>').join('');
}
const coarse = () => window.matchMedia && matchMedia('(pointer:coarse)').matches;
function runningFor(id) {
  return OS.WM.wins.find(w => w.app === id && !w.hidden);
}
function trayHTML() {
  const bat = OS.battery;
  const lvl = bat ? Math.round(bat.level * 100) : 100, chg = bat && bat.charging;
  const on = navigator.onLine !== false;
  return '<button class="tray" data-a="net" title="' + (on ? 'Connected' : 'Offline') + '" aria-label="' + (on ? 'Connected' : 'Offline') + '">' + (on ? OS.ico.wifi : OS.ico.wifiOff) + '</button>' +
    '<button class="tray" data-a="bat" title="Battery ' + lvl + '%' + (chg ? ' (charging)' : '') + '" aria-label="Battery ' + lvl + ' percent"><svg viewBox="0 0 28 14" class="batt"><rect x="1" y="1" width="23" height="12" rx="3" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="25" y="4.500" width="2" height="5" rx="1" fill="currentColor"/><rect x="3" y="3" width="' + (19 * lvl / 100).toFixed(1) + '" height="8" rx="1.500" fill="' + (lvl <= 20 && !chg ? '#d64545' : 'currentColor') + '"/></svg></button>' +
    '<button class="tray tupd" data-a="upd" title="What\'s new" aria-label="What\'s new">' + OS.ico.info + (OS.hasNewUpdate && OS.hasNewUpdate() ? '<i class="tdot"></i>' : '') + '</button>' +
    '<button class="dclock" id="dclock" data-a="cal" aria-label="Calendar"></button>';
}
OS.on('updates', () => { if (typeof deskShown !== 'undefined' && deskShown) renderDock(); });
function renderDock() {
  const dock = $('#dock'); const run = OS.WM.visible().map(w => w.app);
  const pins = OS.S.pins.filter(i => OS.apps[i]);
  const ids = pins.concat(OS.S.installed.filter(i => OS.apps[i] && !pins.includes(i) && false)).concat(run.filter(a => !pins.includes(a) && A[a]));
  const seen = new Set(); const list = ids.filter(i => !seen.has(i) && seen.add(i));
  const sz = OS.S.prefs.tbIcons;
  dock.innerHTML = '<span class="tb-l"></span><span class="tb-c"><button class="dstart" data-a="start" aria-label="' + esc(OS.t('startMenu')) + '" title="' + esc(OS.t('startMenu')) + '"><span class="brandlogo"><img src="logo.png" alt=""></span></button>' +
    list.map(id => { const w = runningFor(id); return '<button class="dapp' + (w ? ' run' : '') + (w && OS.WM.active === w && !w.min ? ' act' : '') + '" data-id="' + id + '" title="' + esc(OS.t(id)) + '" aria-label="' + esc(OS.t(id)) + '">' + OS.tile(id, sz) + '</button>'; }).join('') + '</span>' +
    '<span class="tb-r">' + trayHTML() + '</span>';
  tickClocks();
  const lights = $('#lights');
  if (OS.S.xmas) { if (!lights.firstChild) { let h = ''; for (let k = 0; k < 28; k++) h += '<i style="animation-delay:' + ((k * .37) % 2.4).toFixed(2) + 's;--lc:' + ['#e74c3c', '#f1c40f', '#2ecc71', '#3498db'][k % 4] + '"></i>'; lights.innerHTML = h; } } else lights.innerHTML = '';
}
OS.WM.onChange(() => { if (deskShown) renderDock(); });
OS.on('apps', () => { if (deskShown) { renderDesk(); renderDock(); } });
OS.on('apply', () => { if (deskShown) renderDock(); });
OS.on('lang', () => { if (deskShown) { renderDesk(); renderDock(); } });

/* start menu */
function toggleStart() {
  const m = $('#startmenu');
  if (!m.hidden) { m.hidden = true; return; }
  closeMenus(); const u = OS.S.user;
  m.innerHTML = '<div class="sm-search">' + OS.ico.search + '<input placeholder="' + esc(OS.t('searchApps')) + '" aria-label="' + esc(OS.t('searchApps')) + '"></div><div class="sm-t">' + esc(OS.t('allApps')) + '</div><div class="sm-grid"></div><div class="sm-foot"><div class="sm-user">' + OS.avatarHTML(u, 34) + '<b>' + esc(u.name || '') + '</b></div><button data-a="lock" title="' + esc(OS.t('lock')) + '" aria-label="' + esc(OS.t('lock')) + '">' + OS.ico.lock + '</button><button data-a="off" title="' + esc(OS.t('shutdown')) + '" aria-label="' + esc(OS.t('shutdown')) + '">' + OS.ico.power + '</button></div>';
  m.hidden = false;
  const g = $('.sm-grid', m), inp = $('input', m);
  const fill = () => {
    const q = inp.value.trim().toLowerCase();
    const ids = allApps().filter(id => !q || OS.t(id).toLowerCase().includes(q));
    // uninstalled store apps are searchable too
    const extra = q ? Object.keys(OS.STORE).filter(k => !OS.S.installed.includes(k) && OS.t(k).toLowerCase().includes(q)) : [];
    g.innerHTML = ids.map(id => '<button data-id="' + id + '">' + OS.tile(id, 46) + '<span>' + esc(OS.t(id)) + '</span></button>').join('') + extra.map(id => '<button data-st="' + id + '" class="dim">' + OS.tile(id, 46) + '<span>' + esc(OS.t(id)) + '</span></button>').join('') || '<p class="omp">' + esc(OS.t('noApps')) + '</p>';
  };
  inp.oninput = fill; fill();
  inp.onkeydown = e => { if (e.key === 'Enter') { const b = $('.sm-grid button', m); if (b) b.click(); } };
  m.onclick = e => {
    const b = e.target.closest('[data-id]'); if (b) { open(b.dataset.id); return; }
    const s = e.target.closest('[data-st]'); if (s) { m.hidden = true; OS.WM.open('store'); return; }
    const a = e.target.closest('[data-a]'); if (!a) return;
    if (a.dataset.a === 'lock') lock(); else if (a.dataset.a === 'off') power();
  };
  setTimeout(() => inp.focus(), 40);
}

/* calendar popover */
let calY, calM;
function toggleCal() {
  const p = $('#calpop');
  if (!p.hidden) { p.hidden = true; return; }
  closeMenus(); const n = new Date(); calY = n.getFullYear(); calM = n.getMonth(); drawCal(); p.hidden = false;
}
function drawCal() {
  const p = $('#calpop'), now = new Date();
  const first = new Date(calY, calM, 1), days = new Date(calY, calM + 1, 0).getDate(), off = first.getDay();
  const names = []; for (let k = 0; k < 7; k++) names.push(new Date(2023, 0, 1 + k).toLocaleDateString([], { weekday: 'narrow' }));
  let cells = ''; for (let k = 0; k < off; k++) cells += '<i></i>';
  for (let d = 1; d <= days; d++) cells += '<b class="' + (d === now.getDate() && calM === now.getMonth() && calY === now.getFullYear() ? 'today' : '') + '">' + d + '</b>';
  p.innerHTML = '<div class="cp-big">' + esc(OS.fmtTime(now, true)) + '</div><div class="cp-date">' + esc(OS.fmtDate(now, true)) + '</div><div class="cp-nav"><button data-m="-1" aria-label="Previous month">' + OS.ico.chevL + '</button><span>' + esc(first.toLocaleDateString([], { month: 'long', year: 'numeric' })) + '</span><button data-m="1" aria-label="Next month">' + OS.ico.chevR + '</button></div><div class="cp-grid">' + names.map(n => '<u>' + esc(n) + '</u>').join('') + cells + '</div>';
  p.onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; calM += +b.dataset.m; if (calM < 0) { calM = 11; calY--; } if (calM > 11) { calM = 0; calY++; } drawCal(); };
}
function closeMenus() { const a = $('#startmenu'), b = $('#calpop'); if (a) a.hidden = true; if (b) b.hidden = true; }

/* ---------------- interactions ---------------- */
function wire() {
  const os = $('#os');
  // desktop icons
  $('#dicons').addEventListener('click', e => {
    const b = e.target.closest('.dicon'); if (!b) return;
    $$('.dicon').forEach(x => x.classList.toggle('sel', x === b));
    if (coarse() || e.detail === 0) open(b.dataset.id);
  });
  $('#dicons').addEventListener('dblclick', e => { const b = e.target.closest('.dicon'); if (b) open(b.dataset.id); });
  // dock
  $('#dockwrap').addEventListener('click', e => {
    const s = e.target.closest('[data-a]');
    if (s) { e.stopPropagation(); if (s.dataset.a === 'start') toggleStart(); else if (s.dataset.a === 'cal') toggleCal(); else if (s.dataset.a === 'upd') OS.updateLog(); else if (s.dataset.a === 'net') OS.toast(navigator.onLine !== false ? 'Connected to the internet' : 'You are offline'); else if (s.dataset.a === 'bat') OS.toast(OS.battery ? 'Battery ' + Math.round(OS.battery.level * 100) + '%' + (OS.battery.charging ? ', charging' : '') : 'Battery info is not available here'); return; }
    const b = e.target.closest('.dapp'); if (!b) return; closeMenus();
    const w = runningFor(b.dataset.id);
    if (w) OS.WM.toggleFromDock(w); else open(b.dataset.id);
  });
  $('#dockwrap').addEventListener('contextmenu', e => {
    const b = e.target.closest('.dapp'); if (!b) return; e.preventDefault();
    const w = runningFor(b.dataset.id);
    const id = b.dataset.id, pinned = OS.S.pins.includes(id);
    OS.ctx(e.clientX, e.clientY, [{ label: 'Open', fn: () => open(id) }, { label: pinned ? 'Unpin from taskbar' : 'Pin to taskbar', fn: () => { if (pinned) OS.S.pins = OS.S.pins.filter(x => x !== id); else OS.S.pins.push(id); OS.save(); renderDock(); } }].concat(w ? [{ label: 'Close', fn: () => OS.WM.close(w), danger: true }] : []));
  });
  // click on empty desktop
  $('#desk').addEventListener('pointerdown', e => { if (e.target.id === 'desk' || e.target.id === 'dicons' || e.target.id === 'wins') { closeMenus(); OS.WM.blur(); $$('.dicon.sel').forEach(x => x.classList.remove('sel')); } });
  document.addEventListener('pointerdown', e => {
    if (!e.target.closest('#startmenu,#calpop,#dockwrap')) closeMenus();
  }, true);
  // desktop context menu
  $('#desk').addEventListener('contextmenu', e => {
    if (e.target.closest('.owin')) return; e.preventDefault();
    const ic = e.target.closest('.dicon');
    if (ic) { OS.ctx(e.clientX, e.clientY, [{ label: 'Open', fn: () => open(ic.dataset.id), icon: 'play' }]); return; }
    OS.ctx(e.clientX, e.clientY, [
      { label: OS.t('files'), icon: 'files', fn: () => open('files') }, { label: OS.t('terminal'), icon: 'terminal', fn: () => open('terminal') }, '-',
      { label: OS.t('changeWall'), icon: 'image', fn: () => OS.WM.open('settings', { tab: 'wallpaper' }) }, { label: OS.t('openSettings'), icon: 'settings', fn: () => open('settings') }, '-',
      { label: OS.t('lock'), icon: 'lock', fn: () => lock() }
    ]);
  });
  // keyboard
  document.addEventListener('keydown', e => {
    if (!deskShown || $('#os').classList.contains('is-locked') || $('#os').classList.contains('is-wiz')) return;
    if (e.key === 'Escape') closeMenus();
    if ((e.altKey || e.metaKey) && e.code === 'Space') { e.preventDefault(); toggleStart(); }
    if (e.altKey && e.code === 'KeyQ') { const w = OS.WM.active; if (w) { e.preventDefault(); OS.WM.close(w); } }
    if (e.key === 'Enter' && document.activeElement && document.activeElement.classList && document.activeElement.classList.contains('dicon')) open(document.activeElement.dataset.id);
  });
  // tray: network + battery
  addEventListener('online', () => deskShown && renderDock()); addEventListener('offline', () => deskShown && renderDock());
  if (navigator.getBattery) navigator.getBattery().then(b => { OS.battery = b; const up = () => deskShown && renderDock(); ['levelchange', 'chargingchange'].forEach(ev => b.addEventListener(ev, up)); up(); }).catch(() => {});
  // auto-lock after idle
  let lastAct = Date.now();
  ['pointerdown', 'keydown', 'pointermove', 'wheel'].forEach(ev => document.addEventListener(ev, () => { lastAct = Date.now(); }, true));
  setInterval(() => { const m = OS.S.prefs.autolock; if (!m || !deskShown || OS.pwType() === 'none') return; const L = $('#lock'); if (L && !L.hidden) return; if ($('#os').classList.contains('is-wiz')) return; if (Date.now() - lastAct > m * 60000) lock(); }, 5000);
  OS.on('prefs', () => { if (deskShown) { renderDesk(); renderDock(); } });
  // keep clocks ticking
  setInterval(() => { tickClocks(); const p = $('#calpop'); if (p && !p.hidden) { const b = $('.cp-big', p), d = $('.cp-date', p); if (b) b.textContent = OS.fmtTime(new Date(), true); if (d) d.textContent = OS.fmtDate(new Date(), true); } }, 1000);
  OS.on('apply', () => { if ($('#lock') && !$('#lock').hidden) tickClocks(); });
  void os;
}

/* ============================================================
   Start
   ============================================================ */
function start() {
  build(); wire();
  OS.apply();
  const url = new URL(location.href);
  const s = OS.S;
  const boot = () => { if (!s.setup) wizard(false); else if (s.user.pw) lock(); else desktopIn(); };
  // reveal once the shell splash fades
  setTimeout(boot, 120);
  window.__OS_READY = true;
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
