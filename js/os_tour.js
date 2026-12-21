/* ============================================================
   SproutOS — guided tour (spotlight)
   ============================================================ */
(function () {
'use strict';
const OS = window.OS, { $, esc, el } = OS;
const STEPS = [
  { t: 'Welcome to SproutOS', d: 'A quick tour of where everything is. It takes about 30 seconds, and you can skip it any time.', big: true },
  { sel: '#dicons', t: 'Your desktop', d: 'Apps live here as icons. Click one to open it. Windows can be dragged, resized, snapped to the edges and minimized.', pos: 'right' },
  { sel: '#dock .dstart', t: 'Start menu', d: 'Search every app and lock or shut down from here. Alt+Space opens it from anywhere.', pos: 'top' },
  { sel: '#dock .tb-c', t: 'Taskbar', d: 'Pinned and running apps sit here. Right-click an app to pin or unpin it.', pos: 'top' },
  { sel: '#dock [data-id="games"]', alt: '#dock .tb-c', t: 'Games', d: 'The games library. Search it, favorite games, or add your own links. Games open in their own browser tab. Anything that is not a game title is searched with Brave.', pos: 'top' },
  { sel: '.dicon[data-id="store"]', alt: '#dicons', t: 'Sprout Store', d: 'Add more apps: Notes, Paint, Pomodoro, Sprout Modeler, Sprout Movies and others.', pos: 'right' },
  { sel: '#dock .tb-r', t: 'Status area', d: 'Wi-Fi, battery and the clock. Click the clock to open the calendar.', pos: 'top' },
  { sel: '#dock .tupd', alt: '#dock .tb-r', t: 'What’s new', d: 'This small button shows the update log. A dot appears when something new is added, and nothing pops up on its own.', pos: 'top', log: true },
  { sel: '#dock [data-id="settings"]', alt: '#dock .tb-c', t: 'Settings', d: 'Change the theme, wallpaper, cursor, language, sign-in method and more. You can replay this tour from Settings → About.', pos: 'top' },
  { t: 'You are all set', d: 'Have fun. Tip: right-click the desktop for quick options.', big: true, last: true }
];
let live = null;
OS.tour = function (force) {
  if (live) return;
  if (!force && OS.S.tourDone) return;
  const os = $('#os'); let i = 0;
  const wrap = el('div', 'otour'); wrap.innerHTML = '<div class="ot-hole"></div><div class="ot-card" role="dialog" aria-label="SproutOS tour"><div class="ot-dots"></div><h3></h3><p></p><div class="ot-x" hidden></div><div class="ot-foot"><button class="obtn" data-t="skip">Skip tour</button><span class="osp"></span><button class="obtn" data-t="back">Back</button><button class="obtn pri" data-t="next">Next</button></div></div>';
  os.appendChild(wrap); live = wrap;
  const hole = $('.ot-hole', wrap), card = $('.ot-card', wrap);
  function find(s) { const n = s.sel && (document.querySelector(s.sel) || (s.alt && document.querySelector(s.alt))); return n && n.getBoundingClientRect().width ? n : null; }
  function show() {
    const s = STEPS[i], n = find(s), W = window.innerWidth, H = window.innerHeight;
    $('h3', card).textContent = s.t; $('p', card).textContent = s.d;
    $('.ot-dots', card).innerHTML = STEPS.map((_, k) => '<i class="' + (k === i ? 'on' : k < i ? 'done' : '') + '"></i>').join('');
    $('[data-t=back]', card).style.visibility = i ? 'visible' : 'hidden';
    $('[data-t=next]', card).textContent = s.last ? 'Start using SproutOS' : (i === 0 ? 'Start tour' : 'Next');
    $('[data-t=skip]', card).style.visibility = s.last ? 'hidden' : 'visible';
    const xb = $('.ot-x', card); xb.hidden = !s.log; if (s.log) { xb.innerHTML = ''; xb.appendChild(OS.updateLogEl(1)); const m = el('button', 'obtn', 'See the full log'); m.onclick = () => { OS.updateLog(); }; xb.appendChild(m); }
    card.classList.remove('pop'); void card.offsetWidth; card.classList.add('pop');
    wrap.classList.toggle('center', !n);
    if (!n) { hole.style.cssText = 'left:50%;top:50%;width:0;height:0;border-radius:50%'; card.style.left = '50%'; card.style.top = '50%'; card.style.transform = 'translate(-50%,-50%)'; return; }
    const r = n.getBoundingClientRect(), pad = 8;
    hole.style.left = (r.left - pad) + 'px'; hole.style.top = (r.top - pad) + 'px'; hole.style.width = (r.width + pad * 2) + 'px'; hole.style.height = (r.height + pad * 2) + 'px'; hole.style.borderRadius = '18px';
    card.style.transform = 'none';
    const cw = Math.min(340, W - 24), ch = card.offsetHeight || 190; card.style.width = cw + 'px';
    let x, y;
    if (s.pos === 'right' && r.right + cw + 24 < W) { x = r.right + 20; y = r.top + 10; }
    else { x = r.left + r.width / 2 - cw / 2; y = r.top - ch - 20; if (y < 12) y = r.bottom + 20; }
    card.style.left = Math.max(12, Math.min(x, W - cw - 12)) + 'px'; card.style.top = Math.max(12, Math.min(y, H - ch - 12)) + 'px';
  }
  function end(done) { OS.S.tourDone = true; OS.S.seenUpdate = OS.latestUpdate().v; OS.save(); document.removeEventListener('keydown', kd, true); window.removeEventListener('resize', show); wrap.classList.add('out'); setTimeout(() => { wrap.remove(); live = null; }, 250); }
  function kd(e) { if (e.key === 'Escape') { e.stopPropagation(); end(); } else if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); go(1); } else if (e.key === 'ArrowLeft') { e.stopPropagation(); go(-1); } }
  function go(d) { if (d > 0 && i === STEPS.length - 1) return end(true); i = Math.max(0, Math.min(STEPS.length - 1, i + d)); show(); }
  wrap.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; if (b.dataset.t === 'skip') end(); else go(b.dataset.t === 'next' ? 1 : -1); });
  document.addEventListener('keydown', kd, true); window.addEventListener('resize', show);
  requestAnimationFrame(show);
};
})();
