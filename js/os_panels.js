/* ============================================================
   SproutOS — shared panels (used by the setup wizard AND Settings)
   Each panel: (box, host) -> optional controller
   host = { mode: 'wizard'|'settings', rerender() }
   ============================================================ */
(function () {
'use strict';
const OS = window.OS, { $, $$, esc, el } = OS;
const P = OS.panels = {};
const commit = () => { OS.save(); OS.apply(); };

/* ---- password helpers ---- */
async function sha(s) {
  try {
    const b = new TextEncoder().encode(s); const h = await crypto.subtle.digest('SHA-256', b);
    return Array.from(new Uint8Array(h)).map(x => x.toString(16).padStart(2, '0')).join('');
  } catch (e) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return 'x' + (h >>> 0).toString(16); }
}
OS.makePw = async (p, type) => { const salt = Math.random().toString(36).slice(2, 10); return { type: type || 'pw', salt, hash: await sha(salt + p) }; };
OS.pwType = () => { const pw = OS.S.user.pw; return pw ? (pw.type || 'pw') : 'none'; };

/* ---- 3x3 pattern pad: drag across dots; onDone(secretString, count) ---- */
OS.patternPad = (box, onDone) => {
  const NS = 'http://www.w3.org/2000/svg';
  box.innerHTML = '<svg class="opad" viewBox="0 0 240 240" role="application" aria-label="Pattern pad"><polyline class="opl" points=""/>' +
    Array.from({ length: 9 }, (_, i) => '<circle class="opd" data-i="' + i + '" cx="' + (40 + (i % 3) * 80) + '" cy="' + (40 + Math.floor(i / 3) * 80) + '" r="9"/>').join('') + '</svg>';
  const svg = box.firstChild, line = svg.querySelector('.opl'), dots = Array.from(svg.querySelectorAll('.opd'));
  let path = [], drawing = false, locked = false;
  const C = i => [40 + (i % 3) * 80, 40 + Math.floor(i / 3) * 80];
  const pt = e => { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left) * 240 / r.width, (e.clientY - r.top) * 240 / r.height]; };
  function draw(cur) {
    const pts = path.map(i => C(i).join(','));
    if (cur) pts.push(cur.join(','));
    line.setAttribute('points', pts.join(' '));
    dots.forEach((d, i) => d.classList.toggle('on', path.includes(i)));
  }
  function hit(e) {
    const [x, y] = pt(e);
    for (let i = 0; i < 9; i++) { const c = C(i); if (Math.hypot(c[0] - x, c[1] - y) < 30 && !path.includes(i)) path.push(i); }
    draw([x, y]);
  }
  svg.addEventListener('pointerdown', e => { if (locked) return; e.preventDefault(); drawing = true; path = []; svg.classList.remove('bad', 'good'); try { svg.setPointerCapture(e.pointerId); } catch (x) {} hit(e); });
  svg.addEventListener('pointermove', e => { if (drawing && !locked) hit(e); });
  const end = () => { if (!drawing) return; drawing = false; draw(null); if (path.length) onDone(path.join(''), path.length); };
  svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
  return {
    flash(ok) { locked = true; svg.classList.add(ok ? 'good' : 'bad'); setTimeout(() => { path = []; draw(null); svg.classList.remove('bad', 'good'); locked = false; }, 650); },
    reset() { path = []; draw(null); svg.classList.remove('bad', 'good'); locked = false; }
  };
};

/* ---- ask for the current sign-in before changing it ---- */
OS.verifyCurrent = async () => {
  const type = OS.pwType(); if (type === 'none') return true;
  const body = el('div', 'overify');
  if (type === 'pat') {
    body.innerHTML = '<p class="omp">' + esc(OS.t('patDraw')) + '</p><div class="opadbox"></div>';
    const r = await OS.modal({ title: OS.t('curPw'), body, buttons: [{ label: 'Cancel', value: false }], cancelValue: false, ready: (m, close) => {
      const pad = OS.patternPad(m.querySelector('.opadbox'), async sec => { if (await OS.checkPw(sec)) close(true); else pad.flash(false); });
    } });
    return r === true;
  }
  body.innerHTML = '<input class="oinp" type="password" autocomplete="off"' + (type === 'pin' ? ' inputmode="numeric" maxlength="8"' : '') + ' aria-label="' + esc(OS.t('curPw')) + '">';
  const r = await OS.modal({ title: OS.t('curPw'), body, buttons: [{ label: 'Cancel', value: null }, { label: 'OK', primary: true, value: () => body.querySelector('input').value }], cancelValue: null });
  return typeof r === 'string' && await OS.checkPw(r);
};
OS.checkPw = async p => { const pw = OS.S.user.pw; if (!pw) return true; return (await sha(pw.salt + p)) === pw.hash; };

/* ---- language ---- */
P.language = (box, host) => {
  const S = OS.S;
  box.innerHTML = '<input class="oinp" placeholder="Search ' + OS.LANGS.length + ' languages…" aria-label="Search languages"><div class="olangs"><div class="ogrid"></div></div>';
  const grid = $('.ogrid', box), q = $('input', box);
  function fill() {
    const f = q.value.trim().toLowerCase();
    const list = OS.LANGS.filter(l => !f || l[1].toLowerCase().includes(f) || l[0].toLowerCase().includes(f));
    grid.innerHTML = list.map(l => '<button class="oopt' + (S.lang === l[0] ? ' sel' : '') + '" data-l="' + l[0] + '" lang="' + l[0] + '">' + esc(l[1]) + '' + '</button>').join('') || '<p class="omp">No match</p>';
    const sel = $('.sel', grid); if (sel && !f) sel.scrollIntoView({ block: 'nearest' });
  }
  q.addEventListener('input', fill);
  grid.addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (!b) return; S.lang = b.dataset.l; commit(); host.rerender(); OS.emit('lang'); });
  fill();
};

/* ---- theme ---- */
P.theme = (box, host) => {
  const card = (id, label, wall) => '<button class="othm' + (OS.S.theme === id ? ' sel' : '') + '" data-t="' + id + '"><div class="wthumb ' + (id === 'dark' ? 'dk' : '') + '">' + OS.wallHTML(wall) + '</div><span>' + esc(label) + '</span></button>';
  box.innerHTML = '<div class="ogrid g2">' + card('light', OS.t('light'), 'live') + card('dark', OS.t('dark'), 'night') + '</div>';
  $$('.othm', box).forEach(b => b.addEventListener('click', () => {
    OS.S.theme = b.dataset.t;
    if (OS.S.theme === 'dark' && OS.S.wall === 'live') OS.S.wall = 'night';
    else if (OS.S.theme === 'light' && OS.S.wall === 'night') OS.S.wall = 'live';
    commit(); host.rerender();
  }));
};

/* ---- accent + decorations ---- */
P.yours = (box, host) => {
  const S = OS.S;
  box.innerHTML = '<div class="olab">' + esc(OS.t('xmasT')) + '</div><div class="oxm"><p>' + esc(OS.t('xmasD')) + '</p><button class="osw' + (S.xmas ? ' on' : '') + '" role="switch" aria-checked="' + !!S.xmas + '" aria-label="' + esc(OS.t('xmasT')) + '"><i></i></button></div>' +
    '<div class="olab">' + esc(OS.t('accent')) + '</div><div class="oswatches">' + OS.ACCENTS.map(a => '<button class="osd' + (S.accent.toLowerCase() === a[0].toLowerCase() ? ' sel' : '') + '" style="background:' + a[0] + '" data-c="' + a[0] + '" title="' + a[1] + '" aria-label="' + a[1] + '"></button>').join('') + '</div>';
  $('.osw', box).addEventListener('click', () => {
    S.xmas = !S.xmas;
    if (S.xmas && S.cursor === 'system') S.cursor = 'ornament';
    else if (!S.xmas && S.cursor === 'ornament') S.cursor = 'system';
    commit(); host.rerender();
  });
  $$('.osd', box).forEach(b => b.addEventListener('click', () => {
    S.accent = b.dataset.c; if (S.user && !S.setup) S.user.color = S.accent; commit(); host.rerender();
  }));
};

/* ---- wallpaper ---- */
P.wallpaper = (box, host) => {
  const S = OS.S;
  const stat = Object.keys(OS.WALLS).filter(k => !OS.WALLS[k].live), live = Object.keys(OS.WALLS).filter(k => OS.WALLS[k].live);
  const item = id => '<button class="owall' + (S.wall === id ? ' sel' : '') + '" data-w="' + id + '"><div class="wthumb">' + OS.wallHTML(id) + '</div><span>' + esc(OS.WALLS[id].name) + '</span></button>';
  box.innerHTML = '<div class="owcols"><div><div class="olab">' + esc(OS.t('walls')) + '</div><div class="owlist">' + stat.map(item).join('') + '</div></div><div><div class="olab">' + esc(OS.t('liveWalls')) + '</div><div class="owlist">' + live.map(item).join('') + '</div></div></div>';
  $$('.owall', box).forEach(b => b.addEventListener('click', () => {
    S.wall = b.dataset.w; commit();
    $$('.owall', box).forEach(x => x.classList.toggle('sel', x === b));
  }));
};

/* ---- cursor ---- */
P.cursor = (box, host) => {
  const S = OS.S;
  const tiles = OS.CURSORS.map(c => '<button class="ocur' + (S.cursor === c[0] ? ' sel' : '') + '" data-c="' + c[0] + '"><div class="cprev">' + OS.curSVG(c[0], 28) + '</div><span>' + c[1] + '</span></button>').join('');
  const custom = S.cursorImg ? '<button class="ocur' + (S.cursor === 'custom' ? ' sel' : '') + '" data-c="custom"><div class="cprev"><img src="' + S.cursorImg + '" width="28" height="28" alt=""></div><span>Custom</span></button>' : '';
  box.innerHTML = '<div class="ogrid g4">' + tiles + custom + '</div>' +
    '<div class="olab">' + esc(OS.t('size')) + '</div><div class="oseg">' + ['s', 'm', 'l'].map(z => '<button class="' + (S.cursorSize === z ? 'sel' : '') + '" data-z="' + z + '">' + z.toUpperCase() + '</button>').join('') + '</div>' +
    '<div class="olab">' + esc(OS.t('own')) + '</div><div class="orow"><button class="obtn" data-a="pick">' + esc(OS.t('chooseImg')) + '</button>' + (S.cursorImg ? '<button class="obtn" data-a="clr">' + esc(OS.t('clear')) + '</button>' : '') + '<input type="file" accept="image/*" hidden></div>';
  $$('.ocur', box).forEach(b => b.addEventListener('click', () => { S.cursor = b.dataset.c; commit(); host.rerender(); }));
  $$('.oseg button', box).forEach(b => b.addEventListener('click', () => { S.cursorSize = b.dataset.z; commit(); host.rerender(); }));
  const inp = $('input[type=file]', box);
  $('[data-a=pick]', box).addEventListener('click', () => inp.click());
  const clr = $('[data-a=clr]', box); if (clr) clr.addEventListener('click', () => { S.cursorImg = null; if (S.cursor === 'custom') S.cursor = 'system'; commit(); host.rerender(); });
  inp.addEventListener('change', () => {
    const f = inp.files[0]; if (!f) return;
    const fr = new FileReader();
    fr.onload = () => {
      const im = new Image();
      im.onload = () => {
        const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d');
        const sc = Math.min(32 / im.width, 32 / im.height); g.drawImage(im, 0, 0, im.width * sc, im.height * sc);
        S.cursorImg = c.toDataURL('image/png'); S.cursor = 'custom'; commit(); host.rerender();
      };
      im.onerror = () => OS.toast('That image could not be read');
      im.src = fr.result;
    };
    fr.readAsDataURL(f);
  });
};

/* ---- time & date ---- */
P.time = (box, host) => {
  const S = OS.S;
  const sample = d => d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: !S.h24 });
  const ref = new Date(2026, 0, 1, 15, 45);
  const zones = OS.tzList();
  let cur = OS.tz();
  const opts = '<option value="auto">' + esc(OS.t('auto')) + ' (' + esc((function () { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { return 'UTC'; } })()) + ')</option>' + zones.map(z => '<option value="' + esc(z) + '"' + (S.tz === z ? ' selected' : '') + '>' + esc(z) + '</option>').join('');
  box.innerHTML = '<div class="obig"></div><div class="osmall"></div><div class="ogrid g2" style="margin-top:14px"><button class="oopt tl' + (!S.h24 ? ' sel' : '') + '" data-h="0"><b>' + esc(OS.t('h12')) + '</b><small>' + new Date(2026, 0, 1, 15, 45).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true }) + '</small></button><button class="oopt tl' + (S.h24 ? ' sel' : '') + '" data-h="1"><b>' + esc(OS.t('h24')) + '</b><small>' + new Date(2026, 0, 1, 15, 45).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }) + '</small></button></div>' +
    '<div class="olab">' + esc(OS.t('tz')) + '</div><select class="osel">' + opts + '</select>';
  void ref; void sample; void cur;
  const tick = () => {
    if (!box.isConnected) return clearInterval(iv);
    const d = new Date(); $('.obig', box).textContent = OS.fmtTime(d); $('.osmall', box).textContent = OS.fmtDate(d, true);
  };
  const iv = setInterval(tick, 1000); tick();
  $$('[data-h]', box).forEach(b => b.addEventListener('click', () => { S.h24 = b.dataset.h === '1'; commit(); host.rerender(); }));
  $('.osel', box).addEventListener('change', e => { S.tz = e.target.value; commit(); tick(); });
};

/* ---- account ---- */
P.account = (box, host) => {
  const S = OS.S, U = S.user, mode = host.mode;
  const d = { name: U.name || '', color: U.color || S.accent, icon: U.icon, photo: U.photo, mode: U.pw ? (U.pw.type || 'pw') : (S.setup ? 'none' : 'pw'), patSecret: null, pat1: null };
  const colors = OS.ACCENTS.slice(0, 6).map(a => a[0]);
  let err = '';
  function render() {
    box.innerHTML = '<div class="olab">' + esc(OS.t('yname')) + '</div><input class="oinp" id="an" maxlength="32" autocomplete="off" value="' + esc(d.name) + '">' +
      '<div class="olab">' + esc(OS.t('avColor')) + '</div><div class="oswatches">' + colors.map(c => '<button class="osd' + (d.color === c ? ' sel' : '') + '" style="background:' + c + '" data-c="' + c + '" aria-label="' + c + '"></button>').join('') + '</div>' +
      '<div class="olab">' + esc(OS.t('pic')) + '</div><div class="oprof"><div class="pv">' + OS.avatarHTML(d, 76) + '</div><button class="obtn" data-a="up">' + esc(OS.t('upload')) + '</button><button class="obtn" data-a="cam">' + esc(OS.t('take')) + '</button><input type="file" accept="image/*" hidden></div>' +
      '<div class="oicons">' + OS.PROFILE_ICONS.map(i => '<button class="' + (d.icon === i && !d.photo ? 'sel' : '') + '" data-i="' + i + '" style="background:' + esc(d.color) + '">' + OS.ico[i] + '</button>').join('') + '</div><p class="onote">' + esc(OS.t('optional')) + '</p>' +
      '<div class="olab">' + esc(OS.t('signin')) + '</div><select class="osel" id="am">' + [['pw', 'usePw'], ['pin', 'usePin'], ['pat', 'usePattern'], ['none', 'noPw']].map(o => '<option value="' + o[0] + '"' + (d.mode === o[0] ? ' selected' : '') + '>' + esc(OS.t(o[1])) + '</option>').join('') + '</select>' +
      (d.mode === 'pat' ? '<p class="onote">' + esc(OS.t('patDesc')) + '</p>' : '') +
      (d.mode === 'pw' ? '<div class="olab">' + esc(OS.t('pw')) + '</div><input class="oinp" id="ap" type="password" autocomplete="new-password"><div class="olab">' + esc(OS.t('pw2')) + '</div><input class="oinp" id="ap2" type="password" autocomplete="new-password"><p class="onote">' + esc(OS.t('pwNote')) + '</p>' : '') +
      (d.mode === 'pin' ? '<div class="olab">' + esc(OS.t('pin')) + '</div><input class="oinp" id="ap" type="password" inputmode="numeric" maxlength="8" autocomplete="off"><div class="olab">' + esc(OS.t('pin2')) + '</div><input class="oinp" id="ap2" type="password" inputmode="numeric" maxlength="8" autocomplete="off"><p class="onote">' + esc(OS.t('pinShort')) + ' ' + esc(OS.t('pwNote')) + '</p>' : '') +
      (d.mode === 'pat' ? '<p class="onote" id="apm">' + esc(d.patSecret ? OS.t('saved') : (d.pat1 ? OS.t('patConfirm') : (U.pw && U.pw.type === 'pat' ? OS.t('patDraw') : OS.t('patNeed')))) + '</p><div class="opadbox" id="apad"></div>' : '') +
      '<p class="oerr" id="aerr">' + esc(err) + '</p>' + (mode === 'settings' ? '<button class="obtn pri" data-a="save">' + esc(OS.t('save')) + '</button>' : '');
    wire();
  }
  function keep() { const n = $('#an', box); if (n) d.name = n.value; }
  function wire() {
    $$('.osd', box).forEach(b => b.addEventListener('click', () => { keep(); d.color = b.dataset.c; render(); }));
    $$('.oicons button', box).forEach(b => b.addEventListener('click', () => { keep(); d.photo = null; d.icon = d.icon === b.dataset.i ? null : b.dataset.i; render(); }));
    $('#am', box).addEventListener('change', e => { keep(); d.mode = e.target.value; d.pat1 = d.patSecret = null; err = ''; render(); });
    const padBox = $('#apad', box);
    if (padBox) {
      const msg = $('#apm', box);
      const pad = OS.patternPad(padBox, sec => {
        if (sec.length < 4) { pad.flash(false); msg.textContent = OS.t('patShort'); d.pat1 = null; return; }
        if (!d.pat1) { d.pat1 = sec; d.patSecret = null; pad.reset(); msg.textContent = OS.t('patConfirm'); return; }
        if (d.pat1 === sec) { d.patSecret = sec; d.pat1 = null; pad.flash(true); msg.textContent = OS.t('saved'); }
        else { d.pat1 = null; d.patSecret = null; pad.flash(false); msg.textContent = OS.t('patMismatch'); }
      });
    }
    const inp = $('input[type=file]', box);
    $('[data-a=up]', box).addEventListener('click', () => inp.click());
    inp.addEventListener('change', () => { const f = inp.files[0]; if (f) readPhoto(f); });
    $('[data-a=cam]', box).addEventListener('click', camera);
    const sv = $('[data-a=save]', box); if (sv) sv.addEventListener('click', async () => { const e = await api.commit(); if (e) { err = e; $('#aerr', box).textContent = e; } else { OS.toast(OS.t('saved')); render(); } });
  }
  function readPhoto(f) {
    keep(); const fr = new FileReader();
    fr.onload = () => {
      const im = new Image();
      im.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 160; const g = c.getContext('2d'); const s = Math.min(im.width, im.height); g.drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, 160, 160); d.photo = c.toDataURL('image/jpeg', .85); render(); };
      im.onerror = () => OS.toast('That image could not be read'); im.src = fr.result;
    };
    fr.readAsDataURL(f);
  }
  async function camera() {
    keep();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { OS.toast("Camera isn't available here"); return; }
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } }); } catch (e) { OS.toast("Camera isn't available here"); return; }
    const v = el('video', 'ovid'); v.autoplay = true; v.playsInline = true; v.muted = true; v.srcObject = stream;
    const r = await OS.modal({ title: OS.t('take'), body: v, buttons: [{ label: 'Cancel', value: false }, { label: 'Capture', primary: true, value: true }], cancelValue: false });
    if (r && v.videoWidth) {
      const c = document.createElement('canvas'); c.width = c.height = 160; const g = c.getContext('2d'); const s = Math.min(v.videoWidth, v.videoHeight);
      g.drawImage(v, (v.videoWidth - s) / 2, (v.videoHeight - s) / 2, s, s, 0, 0, 160, 160); d.photo = c.toDataURL('image/jpeg', .85);
    }
    stream.getTracks().forEach(t => t.stop()); render();
  }
  const api = {
    async commit() {
      keep(); const name = ($('#an', box) || { value: d.name }).value.trim();
      if (!name) return OS.t('needName');
      let newPw = U.pw; const curType = OS.pwType(); let secret = null;
      if (d.mode === 'pw' || d.mode === 'pin') {
        const p = ($('#ap', box) || { value: '' }).value, p2 = ($('#ap2', box) || { value: '' }).value;
        if (!(curType === d.mode && !p)) {
          if (d.mode === 'pin' ? !/^\d{4,8}$/.test(p) : p.length < 4) return OS.t(d.mode === 'pin' ? 'pinShort' : 'pwShort');
          if (p !== p2) return OS.t(d.mode === 'pin' ? 'pinMismatch' : 'pwMismatch');
          secret = p;
        }
      } else if (d.mode === 'pat') {
        if (!(curType === 'pat' && !d.patSecret)) { if (!d.patSecret) return OS.t('patNeed'); secret = d.patSecret; }
      }
      if (U.pw && mode === 'settings' && (secret !== null || d.mode === 'none')) { if (!(await OS.verifyCurrent())) return OS.t('wrongPw'); }
      if (secret !== null) newPw = await OS.makePw(secret, d.mode); else if (d.mode === 'none') newPw = null;
      Object.assign(U, { name, color: d.color, icon: d.icon, photo: d.photo, pw: newPw });
      commit(); return null;
    }
  };
  render(); return api;
};
})();
