/* ============================================================
   SproutOS — more apps (Sprout Store)
   Text Editor · UI Lab · Pomodoro · Sprout AI · Sprout Modeler · Sprout Movies
   ============================================================ */
(function () {
'use strict';
const OS = window.OS, { $, $$, esc, el, FS } = OS;
const A = OS.apps, STORE = OS.STORE;
const LSK = k => { try { return JSON.parse(localStorage.getItem('sprout.os.' + k)); } catch (e) { return null; } };
const LSS = (k, v) => { try { localStorage.setItem('sprout.os.' + k, JSON.stringify(v)); } catch (e) { } };
const SVG = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
const braveUrl = q => 'https://search.brave.com/search?q=' + encodeURIComponent(q);
OS.braveUrl = braveUrl;

/* ---- names, glyphs, store entries ---- */
const NAMES = { texteditor: 'Text Editor', uilab: 'UI Lab', pomodoro: 'Pomodoro', gpt: 'Sprout AI', modeler: 'Sprout Modeler', cinema: 'Sprout Movies' };
Object.keys(NAMES).forEach(k => { OS.L.en[k] = NAMES[k]; });
OS.ico.texteditor = SVG('<path d="M6 3h8l4 4v14H6z" fill="currentColor" fill-opacity=".18"/><path d="M9 11h6M9 14.500h6M9 18h3"/>');
OS.ico.uilab = SVG('<rect x="3" y="5" width="18" height="5.500" rx="2.750" fill="currentColor" fill-opacity=".18"/><circle cx="7" cy="7.750" r="1.700" fill="currentColor"/><rect x="3" y="13.500" width="18" height="5.500" rx="2.750"/><circle cx="17" cy="16.250" r="1.700" fill="currentColor"/>');
OS.ico.pomodoro = SVG('<circle cx="12" cy="13.500" r="7.500" fill="currentColor" fill-opacity=".12"/><path d="M12 9.500v4l2.500 1.500M10 3h4M12 3v3"/>');
OS.ico.gpt = SVG('<path d="M4 5h16a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-7l-4 4v-4H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z" fill="currentColor" fill-opacity=".18"/><circle cx="8.500" cy="10.500" r="1" fill="currentColor"/><circle cx="12" cy="10.500" r="1" fill="currentColor"/><circle cx="15.500" cy="10.500" r="1" fill="currentColor"/>');
OS.ico.modeler = SVG('<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9z" fill="currentColor" fill-opacity=".14"/><path d="M4 7.500l8 4.500 8-4.500M12 12v9"/>');
OS.ico.cinema = SVG('<rect x="3" y="8" width="18" height="12" rx="2" fill="currentColor" fill-opacity=".16"/><path d="M3 8l2.500-4.500M8 8l2.500-4.500M13 8l2.500-4.500M18 8l2.500-4.500"/><path d="M10 11.500v5l4.500-2.500z" fill="currentColor"/>');

// store order matches the Sprout Store shelf
const old = Object.assign({}, STORE);
Object.keys(STORE).forEach(k => delete STORE[k]);
STORE.notes = { cat: 'Productivity', desc: 'Write and keep notes. Each note is a text file in Documents, so Files can find it too.' };
STORE.calculator = { cat: 'Utilities', desc: 'Scientific calculator with keyboard support and a history of your last results.' };
STORE.clock = { cat: 'Utilities', desc: 'Stopwatch, countdown timer and world clock.' };
STORE.paint = { cat: 'Creativity', desc: 'Sketch with brushes and colors, then save a PNG to Pictures.' };
STORE.texteditor = { cat: 'Productivity', desc: 'A quick editor for plain text with word count, wrap and font size. Sprout Code is for programming.' };
STORE.uilab = { cat: 'Developer', desc: 'Try every button, slider, input, scrollbar, menu and glass surface in SproutOS, with theme and accent switchers.' };
STORE.pomodoro = { cat: 'Productivity', desc: 'A focus timer with short and long breaks. It keeps counting when the window is closed.' };
STORE.gpt = { cat: 'Productivity', desc: 'A helper that runs on this device: math, time, notes, opening apps and Brave searches. It is not a cloud AI.' };
STORE.modeler = { cat: 'Creative', desc: 'Build 3D models. Add shapes, move, rotate and scale them, edit vertices, then export OBJ or a picture.' };
STORE.cinema = { cat: 'Entertainment', desc: 'Browse trending movies and TV shows, watch trailers, see where to stream them, and keep a list.' };
Object.keys(old).forEach(k => { if (!STORE[k]) STORE[k] = old[k]; });

/* store cards: show the category like the shelf */
const SC = OS.apps.store;
if (SC && SC.create) {
  const orig = SC.create;
  SC.create = function (win) {
    const r = orig.apply(this, arguments);
    const root = win.body.querySelector('.st') || win.body;
    const patch = () => { $$('.st-card', root).forEach(c => { const b = c.querySelector('[data-i],[data-o]'); const id = b && (b.dataset.i || b.dataset.o); if (!id || !STORE[id] || c.querySelector('.stc')) return; const t = c.querySelector('.stt b'); if (t) t.insertAdjacentHTML('afterend', '<em class="stc">' + esc(STORE[id].cat || '') + '</em>'); }); };
    new MutationObserver(patch).observe(root, { childList: true, subtree: true }); patch();
    return r;
  };
}

/* ======================= Text Editor ======================= */
A.texteditor = {
  name: 'texteditor', variant: 'cream', glyph: 'texteditor', w: 720, h: 500, minW: 380, minH: 280,
  create(win, args) {
    const root = el('div', 'txe'); win.body.appendChild(root);
    root.innerHTML = '<div class="txe-bar"><button class="obtn" data-a="new">New</button><button class="obtn" data-a="open">Open</button><button class="obtn pri" data-a="save">Save</button><button class="obtn" data-a="dl">Download</button><span class="osp"></span>' +
      '<label class="txe-l">Size <select class="osel" data-s="size"><option>12</option><option selected>14</option><option>16</option><option>18</option><option>22</option></select></label>' +
      '<label class="txe-l"><input type="checkbox" data-s="wrap" checked> Wrap</label></div><textarea class="txe-area" spellcheck="true" placeholder="Start typing…"></textarea><div class="txe-st"></div>';
    const ta = $('.txe-area', root), st = $('.txe-st', root);
    let path = args.path || null, dirty = false;
    const dirs = ['/Documents'];
    function stat() { const t = ta.value, w = (t.trim().match(/\S+/g) || []).length; st.textContent = (path || 'Untitled') + (dirty ? ' • unsaved' : '') + '   ·   ' + w + ' words · ' + t.length + ' characters · ' + (t ? t.split('\n').length : 1) + ' lines'; }
    function load(p) { const d = FS.read(p); if (d == null) return; ta.value = d; path = p; dirty = false; stat(); }
    async function save() {
      if (!path) { const n = await OS.prompt('Save as', 'Untitled.txt', 'Save', 'File name'); if (!n) return; const nm = FS.unique('/Documents', n.replace(/[\/\\]/g, '-')); path = '/Documents/' + nm; }
      FS.mkdir('/Documents'); FS.write(path, ta.value); dirty = false; stat(); OS.toast('Saved ' + path);
    }
    root.addEventListener('click', async e => {
      const a = e.target.closest('[data-a]'); if (!a) return;
      if (a.dataset.a === 'new') { if (dirty && !(await OS.confirm('Discard changes?', 'You have unsaved text.', 'Discard', true))) return; ta.value = ''; path = null; dirty = false; stat(); }
      else if (a.dataset.a === 'save') save();
      else if (a.dataset.a === 'open') {
        const files = []; (function walk(d, depth) { FS.list(d).forEach(i => { const p = (d === '/' ? '' : d) + '/' + i.name; if (i.node.t === 'd') { if (depth < 3) walk(p, depth + 1); } else if (/\.(txt|md|json|csv|js|css|html|obj|log)$/i.test(i.name)) files.push(p); }); })('/', 0);
        if (!files.length) { OS.toast('No text files yet'); return; }
        const sel = el('select', 'osel'); sel.size = Math.min(10, files.length); sel.style.width = '100%'; sel.innerHTML = files.map(f => '<option value="' + esc(f) + '">' + esc(f) + '</option>').join(''); sel.value = files[0];
        const r = await OS.modal({ title: 'Open file', body: sel, buttons: [{ label: 'Cancel', value: null }, { label: 'Open', primary: true, value: () => sel.value }], cancelValue: null });
        if (r) load(r);
      } else if (a.dataset.a === 'dl') {
        const b = new Blob([ta.value], { type: 'text/plain' }), u = URL.createObjectURL(b), l = document.createElement('a'); l.href = u; l.download = (path ? FS.base(path) : 'Untitled.txt'); document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000);
      }
    });
    root.addEventListener('change', e => { const s = e.target.dataset.s; if (s === 'size') ta.style.fontSize = e.target.value + 'px'; if (s === 'wrap') ta.style.whiteSpace = e.target.checked ? 'pre-wrap' : 'pre'; });
    ta.style.fontSize = '14px';
    ta.addEventListener('input', () => { dirty = true; stat(); });
    ta.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); save(); } e.stopPropagation(); });
    if (path) load(path); else stat();
    return { onArgs(a) { if (a.path) load(a.path); } };
  }
};

/* ======================= UI Lab ======================= */
A.uilab = {
  name: 'uilab', variant: 'accent2', glyph: 'uilab', w: 760, h: 560, minW: 420, minH: 320, single: true,
  create(win) {
    const root = el('div', 'uil'); win.body.appendChild(root);
    function draw() {
      const S = OS.S;
      root.innerHTML = '<section><h3>Theme</h3><div class="oseg uil-th"><button data-t="light" class="' + (S.theme === 'light' ? 'sel' : '') + '">Light</button><button data-t="dark" class="' + (S.theme === 'dark' ? 'sel' : '') + '">Dark</button></div></section>' +
        '<section><h3>Accent</h3><div class="oswatches">' + OS.ACCENTS.map(a => '<button class="osd' + (S.accent === a[0] ? ' sel' : '') + '" style="background:' + a[0] + '" data-c="' + a[0] + '" aria-label="' + a[1] + '"></button>').join('') + '</div></section>' +
        '<section><h3>Buttons</h3><div class="uil-row"><button class="obtn pri">Primary</button><button class="obtn">Default</button><button class="obtn dng">Danger</button><button class="obtn" disabled>Disabled</button><button class="obtn" data-toast="1">Show a toast</button></div></section>' +
        '<section><h3>Inputs</h3><div class="uil-row"><input class="oinp" placeholder="Text input"><input class="oinp" type="password" placeholder="Password"><select class="osel"><option>Select</option><option>Option two</option></select></div></section>' +
        '<section><h3>Slider and switch</h3><div class="uil-row"><input type="range" value="40" class="uil-rg" aria-label="Slider"><span class="uil-val">40</span><button class="osw on" role="switch" aria-checked="true" data-sw="1"><i></i></button></div></section>' +
        '<section><h3>Segmented control</h3><div class="oseg" data-seg="1"><button class="sel">One</button><button>Two</button><button>Three</button></div></section>' +
        '<section><h3>Scrollbar</h3><div class="uil-scroll">' + Array.from({ length: 14 }, (_, i) => '<p>Scrollable row ' + (i + 1) + '</p>').join('') + '</div></section>' +
        '<section><h3>Menu</h3><button class="obtn" data-menu="1">Open a context menu</button></section>' +
        '<section><h3>Glass surface</h3><div class="uil-glass"><b>Frosted glass</b><span>Taskbar, menus and popups use this look.</span></div></section>' +
        '<section><h3>Dialog</h3><button class="obtn" data-dlg="1">Open a dialog</button></section>';
    }
    draw();
    root.addEventListener('click', async e => {
      const S = OS.S, t = e.target.closest('[data-t]'), c = e.target.closest('[data-c]');
      if (t) { S.theme = t.dataset.t; OS.save(); OS.apply(); draw(); }
      else if (c) { S.accent = c.dataset.c; OS.save(); OS.apply(); draw(); }
      else if (e.target.closest('[data-toast]')) OS.toast('This is a toast message');
      else if (e.target.closest('[data-sw]')) { const b = e.target.closest('[data-sw]'); b.classList.toggle('on'); b.setAttribute('aria-checked', b.classList.contains('on')); }
      else if (e.target.closest('[data-seg] button')) { const b = e.target.closest('button'); $$('button', b.parentNode).forEach(x => x.classList.toggle('sel', x === b)); }
      else if (e.target.closest('[data-menu]')) { const r = e.target.getBoundingClientRect(); OS.ctx(r.left, r.bottom + 4, [{ label: 'Open', icon: 'play', fn: () => OS.toast('Open') }, { label: 'Rename', icon: 'edit', fn: () => OS.toast('Rename') }, '-', { label: 'Delete', icon: 'trash', danger: true, fn: () => OS.toast('Delete') }]); }
      else if (e.target.closest('[data-dlg]')) { await OS.confirm('A dialog', 'Dialogs, buttons and text use your theme and accent.', 'Got it'); }
    });
    root.addEventListener('input', e => { if (e.target.classList.contains('uil-rg')) $('.uil-val', root).textContent = e.target.value; });
    OS.on('apply', () => { if (root.isConnected) { const y = root.scrollTop; draw(); root.scrollTop = y; } });
  }
};

/* ======================= Pomodoro (keeps running when closed) ======================= */
const PM = Object.assign({ mode: 'focus', run: false, endsAt: 0, left: 25 * 60, done: 0, len: { focus: 25, short: 5, long: 15 } }, LSK('pomo') || {});
const PM_NAME = { focus: 'Focus', short: 'Short break', long: 'Long break' };
const pmSave = () => LSS('pomo', PM);
function pmLeft() { return PM.run ? Math.max(0, Math.round((PM.endsAt - Date.now()) / 1000)) : PM.left; }
function pmBeep() { try { const AC = new (window.AudioContext || window.webkitAudioContext)(); [660, 880, 660].forEach((f, i) => { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.15, AC.currentTime + i * .22); g.gain.exponentialRampToValueAtTime(.0001, AC.currentTime + i * .22 + .2); o.connect(g); g.connect(AC.destination); o.start(AC.currentTime + i * .22); o.stop(AC.currentTime + i * .22 + .21); }); } catch (e) { } }
function pmSet(mode) { PM.mode = mode; PM.run = false; PM.left = PM.len[mode] * 60; pmSave(); OS.emit('pomo'); }
setInterval(() => {
  if (PM.run && Date.now() >= PM.endsAt) {
    const was = PM.mode; PM.run = false;
    if (was === 'focus') { PM.done++; PM.mode = PM.done % 4 === 0 ? 'long' : 'short'; } else PM.mode = 'focus';
    PM.left = PM.len[PM.mode] * 60; pmSave(); pmBeep(); OS.toast((was === 'focus' ? 'Focus session done. ' : 'Break over. ') + 'Next: ' + PM_NAME[PM.mode]); OS.emit('pomo');
  } else if (PM.run) OS.emit('pomo-tick');
}, 500);
A.pomodoro = {
  name: 'pomodoro', variant: 'accent', glyph: 'pomodoro', w: 380, h: 480, minW: 320, minH: 420, single: true,
  create(win) {
    const root = el('div', 'pmd'); win.body.appendChild(root);
    root.innerHTML = '<div class="oseg pmd-m"></div><div class="pmd-ring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="54" class="bg"/><circle cx="60" cy="60" r="54" class="fg"/></svg><div class="pmd-t">25:00</div></div><div class="pmd-b"><button class="obtn pri" data-a="go">Start</button><button class="obtn" data-a="reset">Reset</button></div><p class="pmd-c"></p>' +
      '<div class="pmd-set"><label>Focus <input type="number" min="1" max="120" data-l="focus"></label><label>Short <input type="number" min="1" max="60" data-l="short"></label><label>Long <input type="number" min="1" max="90" data-l="long"></label></div><p class="onote">The timer keeps counting when this window is closed.</p>';
    const C = 2 * Math.PI * 54, fg = $('.fg', root); fg.style.strokeDasharray = C;
    function paint() {
      const l = pmLeft(), tot = PM.len[PM.mode] * 60, m = Math.floor(l / 60), s = l % 60;
      $('.pmd-t', root).textContent = String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
      fg.style.strokeDashoffset = C * (1 - (tot ? l / tot : 0));
      $('[data-a=go]', root).textContent = PM.run ? 'Pause' : (l < tot ? 'Resume' : 'Start');
      $('.pmd-m', root).innerHTML = ['focus', 'short', 'long'].map(k => '<button data-k="' + k + '" class="' + (PM.mode === k ? 'sel' : '') + '">' + PM_NAME[k] + '</button>').join('');
      $('.pmd-c', root).textContent = PM.done + ' focus session' + (PM.done === 1 ? '' : 's') + ' completed';
      win.setTitle && win.setTitle('Pomodoro ' + $('.pmd-t', root).textContent);
    }
    $$('[data-l]', root).forEach(i => { i.value = PM.len[i.dataset.l]; i.addEventListener('change', () => { const v = Math.max(1, Math.min(120, +i.value || 1)); PM.len[i.dataset.l] = v; i.value = v; if (!PM.run && PM.mode === i.dataset.l) PM.left = v * 60; pmSave(); paint(); }); i.addEventListener('keydown', e => e.stopPropagation()); });
    root.addEventListener('click', e => {
      const k = e.target.closest('[data-k]'), a = e.target.closest('[data-a]');
      if (k) pmSet(k.dataset.k);
      else if (a && a.dataset.a === 'go') { if (PM.run) { PM.left = pmLeft(); PM.run = false; } else { PM.run = true; PM.endsAt = Date.now() + PM.left * 1000; } pmSave(); paint(); }
      else if (a && a.dataset.a === 'reset') { PM.run = false; PM.left = PM.len[PM.mode] * 60; pmSave(); paint(); }
    });
    const gp = () => { if (root.isConnected) paint(); }; OS.on('pomo', gp); OS.on('pomo-tick', gp); paint();
  }
};

/* ======================= Sprout AI (local helper) ======================= */
const JOKES = ['Why do programmers prefer dark mode? Because light attracts bugs.', 'I would tell you a UDP joke, but you might not get it.', 'There are 10 kinds of people: those who understand binary and those who do not.', 'A SQL query walks into a bar, sees two tables and asks: can I join you?', 'Why did the sprout go to school? To grow its mind.'];
const TIPS = ['Press Alt+Space to open the start menu.', 'Right-click a taskbar icon to pin or unpin it.', 'Settings → Privacy can lock SproutOS automatically after you step away.', 'Drop a window against the screen edge to snap it.', 'Import a list of game links from the Games app.'];
A.gpt = {
  name: 'gpt', variant: 'dark', glyph: 'gpt', w: 520, h: 600, minW: 340, minH: 380, single: true,
  create(win) {
    const root = el('div', 'gpt'); win.body.appendChild(root);
    root.innerHTML = '<div class="gpt-note">Sprout AI runs on this device. It does math, tells time, makes notes, opens apps and searches the web with Brave. It cannot answer open questions like a cloud AI.</div><div class="gpt-log" aria-live="polite"></div><form class="gpt-f"><input class="oinp" placeholder="Ask or type a command (try: help)" aria-label="Message"><button class="obtn pri" type="submit">Send</button></form>';
    const log = $('.gpt-log', root), inp = $('input', root);
    const say = (who, html) => { const d = el('div', 'gpt-m ' + who); d.innerHTML = html; log.appendChild(d); log.scrollTop = log.scrollHeight; return d; };
    const appIds = () => Object.keys(A).filter(k => !A[k].alias && (!STORE[k] || OS.S.installed.includes(k)));
    function web(q) { return '<a class="gpt-a" href="' + esc(braveUrl(q)) + '" target="_blank" rel="noopener noreferrer">Search Brave for “' + esc(q) + '” ↗</a>'; }
    function reply(t) {
      const s = t.trim(), l = s.toLowerCase();
      let m;
      if (/^(hi|hello|hey|yo)\b/.test(l)) return 'Hello! Type <b>help</b> to see what I can do.';
      if (l === 'help' || l === '?') return 'Try:<br>• <b>12*(3+4)</b> or <b>sqrt(144)</b> for math<br>• <b>time</b> or <b>date</b><br>• <b>open paint</b> / <b>open settings</b><br>• <b>note buy milk</b> saves a note<br>• <b>search cute cats</b> opens Brave<br>• <b>play slope</b> finds a game<br>• <b>pomodoro</b> starts a focus timer<br>• <b>joke</b> or <b>tip</b>';
      if (/^(time|what time)/.test(l)) return 'It is ' + esc(OS.fmtTime(new Date(), true)) + '.';
      if (/^(date|what('s| is)? (the )?date|today)/.test(l)) return esc(OS.fmtDate(new Date(), true)) + '.';
      if (l === 'joke') return esc(JOKES[Math.floor(Math.random() * JOKES.length)]);
      if (l === 'tip') return esc(TIPS[Math.floor(Math.random() * TIPS.length)]);
      if ((m = l.match(/^open\s+(.+)/))) { const id = appIds().find(k => k === m[1] || OS.t(k).toLowerCase() === m[1]); if (id) { OS.launch(id); return 'Opening ' + esc(OS.t(id)) + '.'; } return 'I could not find an app called “' + esc(m[1]) + '”. Installed apps: ' + esc(appIds().map(k => OS.t(k)).join(', ')) + '.'; }
      if ((m = s.match(/^note\s+([\s\S]+)/i))) { FS.mkdir('/Documents/Notes'); const nm = FS.unique('/Documents/Notes', 'Note from Sprout AI.txt'); FS.write('/Documents/Notes/' + nm, m[1]); return 'Saved to Documents/Notes as “' + esc(nm) + '”.'; }
      if ((m = s.match(/^(?:search|google|brave|look up|find)\s+(.+)/i))) { OS.WM.open('browser', { url: braveUrl(m[1]) }); return 'Searching in Browser. ' + web(m[1]); }
      if ((m = l.match(/^play\s+(.+)/))) { OS.WM.open('games', { url: 'sprout://games?q=' + encodeURIComponent(m[1]) }); return 'Looking for “' + esc(m[1]) + '” in Games.'; }
      if (/^(pomodoro|focus|start (a )?timer)/.test(l)) { OS.launch('pomodoro'); return 'Opening Pomodoro. Press Start to begin.'; }
      if (/[0-9]/.test(s) && /^[0-9+\-*/().,%^ a-z]+$/i.test(s)) { try { const v = OS.evalExpr(s.replace(/,/g, '')); if (typeof v === 'number' && isFinite(v)) return '= <b>' + esc(String(Math.round(v * 1e10) / 1e10)) + '</b>'; } catch (e) { } }
      return 'I cannot answer that on my own, but the web can. ' + web(s);
    }
    $('form', root).addEventListener('submit', e => { e.preventDefault(); const v = inp.value.trim(); if (!v) return; inp.value = ''; say('me', esc(v)); setTimeout(() => say('bot', reply(v)), 120); });
    inp.addEventListener('keydown', e => e.stopPropagation());
    say('bot', 'Hi, I am <b>Sprout AI</b>. Type <b>help</b> to see what I can do.');
    setTimeout(() => inp.focus(), 50);
  }
};

/* ======================= Sprout Modeler ======================= */
const SHAPES = {
  cube: () => ({ v: [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], f: [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [3, 0, 4, 7]] }),
  pyramid: () => ({ v: [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1], [0, 1, 0]], f: [[0, 1, 2, 3], [0, 4, 1], [1, 4, 2], [2, 4, 3], [3, 4, 0]].map(f => f.length === 4 ? f : f) }),
  prism: () => ({ v: [[-1, -1, -1], [1, -1, -1], [0, 1, -1], [-1, -1, 1], [1, -1, 1], [0, 1, 1]], f: [[0, 2, 1], [3, 4, 5], [0, 1, 4, 3], [1, 2, 5, 4], [2, 0, 3, 5]] }),
  plane: () => ({ v: [[-1.5, 0, -1.5], [1.5, 0, -1.5], [1.5, 0, 1.5], [-1.5, 0, 1.5]], f: [[0, 3, 2, 1], [0, 1, 2, 3]] }),
  octahedron: () => ({ v: [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], f: [[0, 2, 4], [4, 2, 1], [1, 2, 5], [5, 2, 0], [4, 3, 0], [1, 3, 4], [5, 3, 1], [0, 3, 5]] }),
  sphere: () => { const v = [[0, 1, 0]], f = [], R = 8, Sg = 6; for (let i = 1; i < Sg; i++) { const p = Math.PI * i / Sg; for (let j = 0; j < R; j++) { const a = 2 * Math.PI * j / R; v.push([Math.sin(p) * Math.cos(a), Math.cos(p), Math.sin(p) * Math.sin(a)]); } } v.push([0, -1, 0]); const last = v.length - 1;
    for (let j = 0; j < R; j++) f.push([0, 1 + (j + 1) % R, 1 + j]);
    for (let i = 0; i < Sg - 2; i++) for (let j = 0; j < R; j++) { const a = 1 + i * R + j, b = 1 + i * R + (j + 1) % R, c = 1 + (i + 1) * R + (j + 1) % R, d = 1 + (i + 1) * R + j; f.push([a, b, c, d]); }
    for (let j = 0; j < R; j++) f.push([last, 1 + (Sg - 2) * R + j, 1 + (Sg - 2) * R + (j + 1) % R]); return { v, f }; }
};
const COLORS = ['#e4572e', '#f3a712', '#4caf50', '#29a3a3', '#3d7bd9', '#8e5bd6', '#d6568f', '#c9c9c9'];
A.modeler = {
  name: 'modeler', variant: 'accent2', glyph: 'modeler', w: 920, h: 600, minW: 520, minH: 380, single: true,
  create(win) {
    const root = el('div', 'mdl'); win.body.appendChild(root);
    root.innerHTML = '<div class="mdl-main"><div class="mdl-bar"><span class="mdl-l">Add</span>' + Object.keys(SHAPES).map(k => '<button class="obtn" data-add="' + k + '">' + k[0].toUpperCase() + k.slice(1) + '</button>').join('') + '<span class="osp"></span><label class="mdl-l"><input type="checkbox" data-o="wire" checked> Wireframe</label><label class="mdl-l"><input type="checkbox" data-o="edit"> Edit vertices</label></div><canvas class="mdl-cv" tabindex="0"></canvas><div class="mdl-hint">Drag empty space to orbit · scroll to zoom · click a shape to select · turn on Edit vertices and drag the dots</div></div>' +
      '<aside class="mdl-side"></aside>';
    const cv = $('.mdl-cv', root), g = cv.getContext('2d'), side = $('.mdl-side', root);
    const objs = []; let sel = -1, vsel = -1, yaw = .7, pitch = .45, dist = 9, wire = true, edit = false, drag = null, nextId = 1;
    function addObj(type) { const s = SHAPES[type](); objs.push({ id: nextId++, name: type[0].toUpperCase() + type.slice(1) + ' ' + nextId, type, v: s.v.map(a => a.slice()), f: s.f.map(a => a.slice()), pos: [0, type === 'plane' ? 0 : 1, 0], rot: [0, 0, 0], sc: [1, 1, 1], color: COLORS[objs.length % COLORS.length] }); sel = objs.length - 1; vsel = -1; panel(); draw(); }
    const rotM = r => { const [a, b, c] = r.map(x => x * Math.PI / 180), ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
      // Rz * Ry * Rx
      return [[cb * cc, sa * sb * cc - ca * sc, ca * sb * cc + sa * sc], [cb * sc, sa * sb * sc + ca * cc, ca * sb * sc - sa * cc], [-sb, sa * cb, ca * cb]]; };
    const mulV = (m, p) => [m[0][0] * p[0] + m[0][1] * p[1] + m[0][2] * p[2], m[1][0] * p[0] + m[1][1] * p[1] + m[1][2] * p[2], m[2][0] * p[0] + m[2][1] * p[1] + m[2][2] * p[2]];
    const mulT = (m, p) => [m[0][0] * p[0] + m[1][0] * p[1] + m[2][0] * p[2], m[0][1] * p[0] + m[1][1] * p[1] + m[2][1] * p[2], m[0][2] * p[0] + m[1][2] * p[1] + m[2][2] * p[2]];
    const world = (o, p) => { const q = mulV(rotM(o.rot), [p[0] * o.sc[0], p[1] * o.sc[1], p[2] * o.sc[2]]); return [q[0] + o.pos[0], q[1] + o.pos[1], q[2] + o.pos[2]]; };
    function cam() { const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch); return { cy, sy, cp, sp }; }
    function toCam(p) { const { cy, sy, cp, sp } = cam(); const x = p[0] * cy - p[2] * sy, z0 = p[0] * sy + p[2] * cy, y = p[1] * cp - z0 * sp, z = p[1] * sp + z0 * cp; return [x, y, z + dist]; }
    function proj(c) { const W = cv.width, H = cv.height, f = Math.min(W, H) * .9; const k = f / Math.max(.2, c[2]); return [W / 2 + c[0] * k, H / 2 - c[1] * k, c[2]]; }
    function size() { const r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1; const w = Math.max(10, Math.round(r.width * d)), h = Math.max(10, Math.round(r.height * d)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } }
    const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); const r = Math.min(255, Math.round((n >> 16) * k)), gg = Math.min(255, Math.round(((n >> 8) & 255) * k)), b = Math.min(255, Math.round((n & 255) * k)); return 'rgb(' + r + ',' + gg + ',' + b + ')'; };
    let polys = [], vdots = [];
    function draw() {
      size(); const W = cv.width, H = cv.height, d = window.devicePixelRatio || 1;
      const dk = OS.S.theme === 'dark'; g.fillStyle = dk ? '#1b1d1a' : '#eceee6'; g.fillRect(0, 0, W, H);
      // grid
      g.strokeStyle = dk ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.09)'; g.lineWidth = d;
      for (let i = -6; i <= 6; i++) { [[[i, 0, -6], [i, 0, 6]], [[-6, 0, i], [6, 0, i]]].forEach(l => { const a = proj(toCam(l[0])), b = proj(toCam(l[1])); if (a[2] > .3 && b[2] > .3) { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); } }); }
      polys = []; vdots = [];
      const light = (() => { const l = [.4, .8, .5], n = Math.hypot(...l); return l.map(x => x / n); })();
      objs.forEach((o, oi) => {
        const wv = o.v.map(p => world(o, p)), cvv = wv.map(toCam), pv = cvv.map(proj);
        o.f.forEach(f => {
          if (f.some(i => cvv[i][2] < .3)) return;
          const a = wv[f[0]], b = wv[f[1]], c = wv[f[2]]; let n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])]; const nl = Math.hypot(...n) || 1; n = n.map(x => x / nl);
          const k = .45 + .55 * Math.abs(n[0] * light[0] + n[1] * light[1] + n[2] * light[2]);
          const z = f.reduce((s, i) => s + cvv[i][2], 0) / f.length;
          polys.push({ oi, pts: f.map(i => pv[i]), z, k });
        });
        if (oi === sel && edit) pv.forEach((p, i) => { if (cvv[i][2] > .3) vdots.push({ i, x: p[0], y: p[1], z: cvv[i][2] }); });
      });
      polys.sort((p, q) => q.z - p.z);
      polys.forEach(p => {
        const o = objs[p.oi]; g.beginPath(); p.pts.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath();
        g.fillStyle = shade(o.color, p.k); g.fill();
        if (wire || p.oi === sel) { g.strokeStyle = p.oi === sel ? (dk ? '#fff' : '#111') : 'rgba(0,0,0,.35)'; g.lineWidth = (p.oi === sel ? 2 : 1) * d; g.stroke(); }
      });
      vdots.forEach(v => { g.beginPath(); g.arc(v.x, v.y, (v.i === vsel ? 8 : 5.500) * d, 0, 7); g.fillStyle = v.i === vsel ? '#ffd23f' : '#fff'; g.fill(); g.strokeStyle = '#111'; g.lineWidth = 1.500 * d; g.stroke(); });
      if (!objs.length) { g.fillStyle = dk ? 'rgba(255,255,255,.55)' : 'rgba(0,0,0,.5)'; g.font = (16 * d) + 'px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText('Add a shape to get started', W / 2, H / 2); }
    }
    function panel() {
      const o = objs[sel];
      if (!o) { side.innerHTML = '<h3>Scene</h3><p class="onote">No shape selected. Add one from the toolbar.</p>' + list(); return; }
      const row = (lab, key, step) => '<div class="mdl-r"><span>' + lab + '</span>' + [0, 1, 2].map(i => '<input type="number" step="' + step + '" data-k="' + key + '" data-i="' + i + '" value="' + (Math.round(o[key][i] * 100) / 100) + '" aria-label="' + lab + ' ' + 'xyz'[i] + '">').join('') + '</div>';
      side.innerHTML = '<h3>' + esc(o.name) + '</h3>' + row('Move', 'pos', .25) + row('Rotate°', 'rot', 15) + row('Scale', 'sc', .1) +
        '<div class="mdl-r"><span>Color</span><div class="mdl-cs">' + COLORS.map(c => '<button data-col="' + c + '" style="background:' + c + '" class="' + (o.color === c ? 'sel' : '') + '" aria-label="' + c + '"></button>').join('') + '</div></div>' +
        (edit ? '<p class="onote">' + (vsel >= 0 ? 'Vertex ' + vsel + ' selected. Drag it, or nudge:' : 'Click a dot, then drag it.') + '</p>' + (vsel >= 0 ? '<div class="mdl-nudge">' + ['x', 'y', 'z'].map((a, i) => '<button class="obtn" data-n="' + i + '" data-d="-1">−' + a + '</button><button class="obtn" data-n="' + i + '" data-d="1">+' + a + '</button>').join('') + '</div>' : '') : '') +
        '<div class="mdl-act"><button class="obtn" data-a="dup">Duplicate</button><button class="obtn dng" data-a="del">Delete</button></div>' + list() +
        '<div class="mdl-exp"><button class="obtn pri" data-a="obj">Export OBJ</button><button class="obtn" data-a="png">Save picture</button></div><p class="onote">Exports are saved in Documents and Pictures.</p>';
    }
    function list() { return objs.length ? '<h3>Shapes</h3><div class="mdl-list">' + objs.map((o, i) => '<button class="' + (i === sel ? 'sel' : '') + '" data-s="' + i + '"><i style="background:' + o.color + '"></i>' + esc(o.name) + '</button>').join('') + '</div>' : ''; }
    function pick(x, y) { const hits = polys.filter(p => inPoly(p.pts, x, y)); if (!hits.length) return -1; hits.sort((a, b) => a.z - b.z); return hits[0].oi; }
    function inPoly(pts, x, y) { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { if (((pts[i][1] > y) !== (pts[j][1] > y)) && (x < (pts[j][0] - pts[i][0]) * (y - pts[i][1]) / (pts[j][1] - pts[i][1]) + pts[i][0])) c = !c; } return c; }
    const ev = e => { const r = cv.getBoundingClientRect(), d = cv.width / r.width; return [(e.clientX - r.left) * d, (e.clientY - r.top) * d]; };
    cv.addEventListener('pointerdown', e => {
      cv.setPointerCapture(e.pointerId); cv.focus(); const [x, y] = ev(e);
      if (edit && sel >= 0) { let best = null, bd = 1e9; vdots.forEach(v => { const dd = Math.hypot(v.x - x, v.y - y); if (dd < bd) { bd = dd; best = v; } }); if (best && bd < 22 * (window.devicePixelRatio || 1)) { vsel = best.i; drag = { t: 'v', x, y }; panel(); draw(); return; } }
      const p = pick(x, y); if (p >= 0) { sel = p; vsel = -1; panel(); draw(); drag = { t: 'o', x, y }; } else drag = { t: 'cam', x, y };
    });
    cv.addEventListener('pointermove', e => {
      if (!drag) return; const [x, y] = ev(e), dx = x - drag.x, dy = y - drag.y; drag.x = x; drag.y = y;
      if (drag.t === 'cam') { yaw -= dx * .008; pitch = Math.max(-1.4, Math.min(1.4, pitch + dy * .008)); draw(); }
      else { const o = objs[sel]; if (!o) return; const { cy, sy, cp, sp } = cam();
        const right = [cy, 0, -sy], up = [-sy * sp, cp, -cy * sp];
        const f = Math.min(cv.width, cv.height) * 1.5;
        let depth = dist; if (drag.t === 'v' && vsel >= 0) depth = Math.max(.5, toCam(world(o, o.v[vsel]))[2]); else depth = Math.max(.5, toCam(o.pos)[2]);
        const k = depth / f, wd = [right[0] * dx * k - up[0] * dy * k, right[1] * dx * k - up[1] * dy * k, right[2] * dx * k - up[2] * dy * k];
        if (drag.t === 'o') { o.pos = o.pos.map((p, i) => p + wd[i]); }
        else if (vsel >= 0) { const m = rotM(o.rot), l = mulT(m, wd); o.v[vsel] = o.v[vsel].map((p, i) => p + l[i] / (o.sc[i] || 1)); }
        draw(); }
    });
    cv.addEventListener('pointerup', () => { if (drag && drag.t !== 'cam') panel(); drag = null; });
    cv.addEventListener('wheel', e => { e.preventDefault(); dist = Math.max(3, Math.min(30, dist * (e.deltaY > 0 ? 1.1 : .9))); draw(); }, { passive: false });
    root.addEventListener('click', async e => {
      const add = e.target.closest('[data-add]'), s = e.target.closest('[data-s]'), c = e.target.closest('[data-col]'), a = e.target.closest('[data-a]'), n = e.target.closest('[data-n]');
      if (add) addObj(add.dataset.add);
      else if (s) { sel = +s.dataset.s; vsel = -1; panel(); draw(); }
      else if (c && objs[sel]) { objs[sel].color = c.dataset.col; panel(); draw(); }
      else if (n && objs[sel] && vsel >= 0) { const o = objs[sel]; o.v[vsel][+n.dataset.n] += .25 * +n.dataset.d; draw(); }
      else if (a && a.dataset.a === 'del' && objs[sel]) { objs.splice(sel, 1); sel = objs.length - 1; vsel = -1; panel(); draw(); }
      else if (a && a.dataset.a === 'dup' && objs[sel]) { const o = JSON.parse(JSON.stringify(objs[sel])); o.id = nextId++; o.name += ' copy'; o.pos[0] += 1; objs.push(o); sel = objs.length - 1; panel(); draw(); }
      else if (a && a.dataset.a === 'obj') exportObj();
      else if (a && a.dataset.a === 'png') { draw(); FS.mkdir('/Pictures'); const nm = FS.unique('/Pictures', 'model.png'); if (FS.write('/Pictures/' + nm, cv.toDataURL('image/png'))) OS.toast('Saved ' + nm + ' to Pictures'); }
    });
    root.addEventListener('change', e => {
      const t = e.target;
      if (t.dataset.o === 'wire') { wire = t.checked; draw(); }
      else if (t.dataset.o === 'edit') { edit = t.checked; vsel = -1; panel(); draw(); }
      else if (t.dataset.k && objs[sel]) { const v = parseFloat(t.value); if (isFinite(v)) { objs[sel][t.dataset.k][+t.dataset.i] = v; draw(); } }
    });
    root.addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') e.stopPropagation(); else if (e.key === 'Delete' && objs[sel]) { objs.splice(sel, 1); sel = objs.length - 1; panel(); draw(); } });
    function exportObj() {
      if (!objs.length) { OS.toast('Add a shape first'); return; }
      let out = '# Sprout Modeler\n', off = 1;
      objs.forEach(o => { out += 'o ' + o.name.replace(/\s+/g, '_') + '\n'; o.v.forEach(p => { const w = world(o, p); out += 'v ' + w.map(x => x.toFixed(5)).join(' ') + '\n'; }); o.f.forEach(f => { out += 'f ' + f.map(i => i + off).join(' ') + '\n'; }); off += o.v.length; });
      FS.mkdir('/Documents'); const nm = FS.unique('/Documents', 'model.obj'); FS.write('/Documents/' + nm, out); OS.toast('Saved ' + nm + ' to Documents');
      try { const b = new Blob([out], { type: 'text/plain' }), u = URL.createObjectURL(b), l = document.createElement('a'); l.href = u; l.download = nm; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000); } catch (e) { }
    }
    const ro = new ResizeObserver(() => draw()); ro.observe(cv);
    addObj('cube'); 
    return { destroy() { ro.disconnect(); } };
  }
};

})();
