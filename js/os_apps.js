/* ============================================================
   SproutOS — apps
   browser/games · files · code · terminal · store ·
   calculator · notes · paint · clock · settings
   ============================================================ */
(function () {
'use strict';
const OS = window.OS, { $, $$, esc, el, FS } = OS;
const A = OS.apps;
const TEXT_EXT = ['txt', 'md', 'js', 'json', 'css', 'html', 'htm', 'csv', 'xml', 'svg', 'ts', 'py', 'log', 'sh', 'yml', 'yaml', 'ini', ''];

/* ---------------- Browser (the SproutOS browser, persistent) ---------------- */
A.games = {
  name: 'games', logo: true, variant: 'logo', glyph: 'games', w: 1080, h: 700, minW: 420, minH: 320, single: true, keep: true,
  create(win, args) {
    const w = $('#win'); w.classList.add('inwin'); win.body.appendChild(w); win.body.classList.add('nopad');
    if (args.url && window.SproutOS) window.SproutOS.open(args.url);
    win.setTitle('SproutOS Games');
    return { onArgs(a) { if (a.url && window.SproutOS) window.SproutOS.open(a.url); } };
  }
};

/* ---------------- Browser (real web pages, separate from Games) ---------------- */
const QUICK = [['Brave Search', 'https://search.brave.com/'], ['Wikipedia', 'https://en.wikipedia.org/'], ['MDN Docs', 'https://developer.mozilla.org/'], ['Internet Archive', 'https://archive.org/'], ['OpenStreetMap', 'https://www.openstreetmap.org/'], ['Hacker News', 'https://news.ycombinator.com/'], ['GitHub', 'https://github.com/'], ['Khan Academy', 'https://www.khanacademy.org/']];
A.browser = {
  name: 'browser', variant: 'accent', glyph: 'browser', w: 1000, h: 640, minW: 420, minH: 320, single: false,
  create(win, args) {
    const root = el('div', 'wb'); win.body.appendChild(root); win.body.classList.add('nopad');
    root.innerHTML = '<div class="wb-tabs"></div><div class="wb-bar"><button data-a="back" title="Back" aria-label="Back">' + OS.ico.chevL + '</button><button data-a="fwd" title="Forward" aria-label="Forward">' + OS.ico.chevR + '</button><button data-a="reload" title="Reload" aria-label="Reload">' + OS.ico.refresh + '</button><button data-a="home" title="Home" aria-label="Home">' + OS.ico.home + '</button><input class="oinp wb-url" placeholder="Search or type a web address" aria-label="Address" spellcheck="false" autocomplete="off"><button data-a="ext" title="Open in a new browser tab" aria-label="Open in a new browser tab">' + OS.ico.external + '</button></div><div class="wb-view"></div>';
    const tabsEl = $('.wb-tabs', root), url = $('.wb-url', root), view = $('.wb-view', root);
    const sbar = el('div', 'wb-sbar'); sbar.hidden = true; view.parentNode.insertBefore(sbar, view);
    let tabs = [], cur = null;
    const norm = v => {
      v = (v || '').trim(); if (!v) return '';
      if (/^(https?:)\/\//i.test(v)) return v;
      if (/^[^\s]+\.[a-z]{2,}([\/?#:].*)?$/i.test(v) && !/\s/.test(v)) return 'https://' + v;
      return 'https://search.brave.com/search?q=' + encodeURIComponent(v);
    };
    const isSearch = u => /^https:\/\/search\.brave\.com\/search/.test(u || '');
    const qOf = u => { try { return new URL(u).searchParams.get('q') || ''; } catch (e) { return ''; } };
    function newTab(u) {
      const t = { id: Math.random().toString(36).slice(2), hist: [], i: -1, title: 'New tab', frame: null, blocked: false };
      tabs.push(t); go(t, u || ''); select(t); return t;
    }
    function go(t, u, noHist) {
      u = u ? norm(u) : '';
      if (!noHist) { t.hist = t.hist.slice(0, t.i + 1); t.hist.push(u); t.i = t.hist.length - 1; }
      t.blocked = false; t.url = u; t.title = u ? hostOf(u) : 'New tab';
      if (t.frame) { t.frame.remove(); t.frame = null; }
      t.adBlocked = !!(u && OS.adblockOn && OS.adblockOn() && OS.isAdHost(u)); t.allowOnce = false; if (t.adBlocked) { OS.countBlock(); t.title = 'Blocked'; }
      t.search = isSearch(u); if (t.search) t.title = 'Search: ' + (qOf(u) || '');
      if (u && !t.search && !t.adBlocked && !OS.S.prefs.webInside) { window.open(u, '_blank', 'noopener,noreferrer'); t.url = ''; t.title = 'New tab'; t.hist[t.i] = ''; }
      if (cur === t) show(); drawTabs();
    }
    const hostOf = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return u; } };
    function select(t) { cur = t; show(); drawTabs(); }
    function drawTabs() {
      tabsEl.innerHTML = tabs.map(t => '<div class="wb-tab' + (t === cur ? ' sel' : '') + '" data-id="' + t.id + '"><span>' + esc(t.title) + '</span><button data-x="' + t.id + '" aria-label="Close tab">×</button></div>').join('') + '<button class="wb-new" data-a="new" aria-label="New tab" title="New tab">+</button>';
    }
    function show() {
      const t = cur; if (!t) return;
      tabs.forEach(x => { if (x.frame) x.frame.hidden = x !== t; });
      $$('.wb-home,.wb-blocked', view).forEach(n => n.remove());
      url.value = t.url || '';
      sbar.hidden = !(t.url && !t.search && !t.blocked && !t.adBlocked); if (!sbar.hidden) sbar.innerHTML = '<span>Page blank or won\'t load? Many sites refuse to be shown inside another page.</span><button class="obtn" data-a="ext">Open in a new tab ↗</button>';
      $('[data-a=back]', root).disabled = t.i <= 0; $('[data-a=fwd]', root).disabled = t.i >= t.hist.length - 1;
      if (!t.url) { homePage(); return; }
      if (t.adBlocked && !t.allowOnce) { adPage(t); return; }
      if (t.search) { searchPage(t); return; }
      if (t.blocked) { blockedPage(t); return; }
      if (!t.frame) {
        const f = document.createElement('iframe'); f.className = 'wb-frame'; f.setAttribute('referrerpolicy', 'no-referrer'); f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-popups allow-downloads'); f.title = t.title; f.src = t.url;
        f.addEventListener('load', () => { if (t.frame === f && !t.blocked) { t.loaded = true; } });
        view.appendChild(f); t.frame = f;
      }
      t.frame.hidden = false;
    }
    function homePage() {
      const h = el('div', 'wb-home');
      h.innerHTML = '<div class="wb-hero"><img src="logo.png" alt=""><h2>Browse the web</h2><form><input class="oinp" placeholder="Search the web or enter an address" aria-label="Search"><button class="obtn pri" type="submit">Go</button></form></div><div class="wb-quick">' +
        QUICK.map(q => '<button data-u="' + q[1] + '"><b>' + esc(q[0][0]) + '</b><span>' + esc(q[0]) + '</span></button>').join('') + '<button data-g="1"><b>' + OS.ico.games + '</b><span>Games</span></button></div>' +
        '<p class="onote">Some websites refuse to be shown inside another page. When that happens, use the ↗ button to open them in a regular browser tab.</p>';
      view.appendChild(h);
      $('form', h).addEventListener('submit', e => { e.preventDefault(); const v = $('input', h).value; if (v.trim()) go(cur, v); });
      h.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.u) go(cur, b.dataset.u); else if (b.dataset.g) OS.launch('games'); });
    }
    function adPage(t) {
      const h = el('div', 'wb-blocked');
      h.innerHTML = '<h3>Blocked by the ad blocker</h3><p><b>' + esc(hostOf(t.url)) + '</b> is on the list of known ad and tracking sites, so SproutOS did not load it.</p><div class="orow"><button class="obtn pri" data-ad="home">Back to start</button><button class="obtn" data-ad="allow">Load it anyway, just this once</button></div>';
      view.appendChild(h);
      h.addEventListener('click', e => { const b = e.target.closest('[data-ad]'); if (!b) return; if (b.dataset.ad === 'home') go(cur, ''); else { t.adBlocked = false; t.allowOnce = true; t.title = hostOf(t.url); drawTabs(); show(); } });
    }
    /* In-app search results. Search engines refuse to be shown inside another page
       (a blank iframe), so SproutOS shows its own results page: matching games,
       Wikipedia results, and one-tap links to the big search engines. */
    function searchPage(t) {
      const q = qOf(t.url), h = el('div', 'wb-blocked wb-sp');
      h.innerHTML = '<div class="wb-results"><div class="wb-results-head"><div><h2>Search: ' + esc(q) + '</h2><p>Brave Search</p></div><span class="wb-brave-badge">B</span></div>' +
        '<form class="wb-results-form"><input class="oinp" value="' + esc(q) + '" aria-label="Search again" placeholder="Search the web"><button class="obtn pri" type="submit">Search</button></form>' +
        '<div class="wb-brave-results"><p class="onote">Searching Brave…</p></div></div>';
      view.appendChild(h);
      $('.wb-results-form', h).addEventListener('submit', e => { e.preventDefault(); const v = $('input', e.currentTarget).value; if (v.trim()) go(cur, v); });
      const box = $('.wb-brave-results', h);
      if (!q) { box.innerHTML = '<p class="onote">Enter a search to see results.</p>'; return; }
      fetch('/api/search?q=' + encodeURIComponent(q))
        .then(async r => { const d = await r.json(); if (!r.ok) throw new Error(d.error || 'Search failed.'); return d; })
        .then(d => {
          const rs = d.results || []; if (!box.isConnected) return;
          box.innerHTML = rs.length ? '<div class="wb-result-list">' + rs.map(r => '<button class="wb-result" type="button" data-rurl="' + esc(r.url) + '"><span class="wb-result-site">' + esc(r.site || r.url) + '</span><b>' + esc(r.title || r.url) + '</b><span>' + esc(r.description || '') + '</span></button>').join('') + '</div>' : '<p class="onote">Brave did not return any results.</p>';
        })
        .catch(err => { if (box.isConnected) box.innerHTML = '<p class="wb-search-error">Could not load Brave results. ' + esc(err.message || 'Check the hosted search service.') + '</p>'; });
      h.addEventListener('click', e => { const b = e.target.closest('[data-rurl]'); if (b) go(cur, b.dataset.rurl); });
    }
    function blockedPage(t) {
      const h = el('div', 'wb-blocked');
      if (t.search) {
        const q = qOf(t.url), list = ((window.SproutOS && SproutOS.catalog && SproutOS.catalog.list) || []).filter(g => q && q.toLowerCase().split(/\s+/).every(w => (g.title || '').toLowerCase().indexOf(w) >= 0)).slice(0, 8);
        h.innerHTML = '<h3>Search: ' + esc(q) + '</h3><p>The page SproutOS is hosted on does not let it show Brave results inside the Browser, so they can\'t be displayed here. Your search is ready on Brave whenever you want it.</p><div class="orow"><button class="obtn pri" data-a="ext">See results on Brave ↗</button><button class="obtn" data-a="home">Back to start</button></div>' +
          (list.length ? '<h4 style="margin:18px 0 8px">Matching games</h4><div class="orow">' + list.map(g => '<button class="obtn" data-gq="' + esc(g.title) + '">' + esc(g.title) + '</button>').join('') + '</div>' : '');
        view.appendChild(h); h.addEventListener('click', e => { const b = e.target.closest('[data-gq]'); if (b) OS.WM.open('games', { url: 'sprout://search?q=' + encodeURIComponent(b.dataset.gq) }); });
        return;
      }
      h.innerHTML = '<h3>' + esc(hostOf(t.url)) + ' can\'t be shown here</h3><p>This site (or SproutOS\'s hosting page) doesn\'t allow being embedded. Open it in a regular browser tab instead.</p><div class="orow"><button class="obtn pri" data-a="ext">Open in a new browser tab ↗</button><button class="obtn" data-a="home">Back to start</button></div>';
      view.appendChild(h);
    }
    // the page's CSP tells us when an embed was refused
    const onCsp = e => {
      if (!cur || !/frame|child/.test(e.violatedDirective || '')) return;
      const t = tabs.find(x => x.url && e.blockedURI && x.url.indexOf(e.blockedURI.replace(/\/$/, '')) === 0) || cur;
      if (t && t.url) { t.blocked = true; if (t.frame) { t.frame.remove(); t.frame = null; } if (t === cur) show(); }
    };
    document.addEventListener('securitypolicyviolation', onCsp);
    root.addEventListener('click', e => {
      const x = e.target.closest('[data-x]'); if (x) { const t = tabs.find(q => q.id === x.dataset.x); close(t); return; }
      const tb = e.target.closest('.wb-tab'); if (tb) { select(tabs.find(q => q.id === tb.dataset.id)); return; }
      const a = e.target.closest('[data-a]'); if (!a || !cur) return;
      const act = a.dataset.a;
      if (act === 'new') { newTab(); url.focus(); }
      else if (act === 'home') go(cur, '');
      else if (act === 'back' && cur.i > 0) { cur.i--; go(cur, cur.hist[cur.i], true); }
      else if (act === 'fwd' && cur.i < cur.hist.length - 1) { cur.i++; go(cur, cur.hist[cur.i], true); }
      else if (act === 'reload' && cur.url) { cur.blocked = false; if (cur.frame) { cur.frame.remove(); cur.frame = null; } show(); }
      else if (act === 'ext' && cur.url) window.open(cur.url, '_blank', 'noopener');
    });
    function close(t) {
      if (!t) return; const i = tabs.indexOf(t); if (t.frame) t.frame.remove(); tabs.splice(i, 1);
      if (!tabs.length) { OS.WM.close(win); return; }
      if (cur === t) select(tabs[Math.max(0, i - 1)]); else drawTabs();
    }
    url.addEventListener('keydown', e => { if (e.key === 'Enter') { const v = url.value; if (v.trim()) go(cur, v); } e.stopPropagation(); });
    url.addEventListener('focus', () => url.select());
    newTab(args.url && !/^sprout:/.test(args.url) ? args.url : '');
    return { onArgs(a) { if (a.url && !/^sprout:/.test(a.url)) newTab(a.url); }, destroy() { document.removeEventListener('securitypolicyviolation', onCsp); } };
  }
};

/* ---------------- Files ---------------- */
A.files = {
  name: 'files', variant: 'cream', glyph: 'files', w: 860, h: 540, minW: 520, minH: 320,
  create(win, args) {
    let cwd = args.path || '/Documents', sel = null;
    const root = el('div', 'fm'); win.body.appendChild(root);
    root.innerHTML = '<aside class="fm-side"></aside><section class="fm-main"><div class="fm-bar"></div><div class="fm-head"><span>Name</span><span>Size</span><span>Modified</span></div><div class="fm-list" tabindex="0"></div><div class="fm-foot"></div></section><input type="file" multiple hidden>';
    const side = $('.fm-side', root), bar = $('.fm-bar', root), list = $('.fm-list', root), foot = $('.fm-foot', root), up = $('input[type=file]', root);
    const places = [['Documents', '/Documents', 'doc'], ['Pictures', '/Pictures', 'image'], ['Downloads', '/Downloads', 'download'], ['Desktop', '/Desktop', 'files'], ['All files', '/', 'folderOpen']];
    function icon(n) { return n.t === 'd' ? OS.ico.folder : FS.isImage(n) ? OS.ico.image : OS.ico.doc; }
    function crumbs() {
      const parts = FS.parts(cwd); let acc = '', h = '<button data-p="/">Home</button>';
      parts.forEach(p => { acc += '/' + p; h += '<i>›</i><button data-p="' + esc(acc) + '">' + esc(p) + '</button>'; });
      return h;
    }
    function render() {
      if (!FS.get(cwd) || FS.get(cwd).t !== 'd') cwd = '/';
      side.innerHTML = places.map(p => '<button class="' + (cwd === p[1] ? 'sel' : '') + '" data-p="' + p[1] + '"><i>' + OS.ico[p[2]] + '</i>' + p[0] + '</button>').join('');
      bar.innerHTML = '<button data-a="up" title="Up" ' + (cwd === '/' ? 'disabled' : '') + '>' + OS.ico.up + '</button><div class="fm-crumbs">' + crumbs() + '</div>' +
        '<button data-a="nd" title="New folder">' + OS.ico.folderPlus + '</button><button data-a="nf" title="New file">' + OS.ico.filePlus + '</button><button data-a="upl" title="Upload">' + OS.ico.upload + '</button>' +
        '<button data-a="ren" title="Rename" ' + (sel ? '' : 'disabled') + '>' + OS.ico.edit + '</button><button data-a="dl" title="Download" ' + (sel ? '' : 'disabled') + '>' + OS.ico.download + '</button><button data-a="del" title="Delete" ' + (sel ? '' : 'disabled') + '>' + OS.ico.trash + '</button>';
      const items = FS.list(cwd);
      if (sel && !items.some(i => i.name === sel)) sel = null;
      list.innerHTML = items.length ? items.map(i => '<div class="fm-row' + (sel === i.name ? ' sel' : '') + '" data-n="' + esc(i.name) + '"><span class="fn"><i>' + icon(i.node) + '</i>' + esc(i.name) + '</span><span>' + (i.node.t === 'd' ? Object.keys(i.node.c).length + ' items' : FS.fmtSize(FS.size(i.node))) + '</span><span>' + (i.node.m ? new Date(i.node.m).toLocaleDateString() : '—') + '</span></div>').join('') : '<div class="fm-empty">This folder is empty.<br><small>Drop files here, or use the buttons above.</small></div>';
      foot.textContent = items.length + ' item' + (items.length === 1 ? '' : 's') + (sel ? ' · ' + sel + ' selected' : '');
      win.setTitle('Files — ' + (FS.base(cwd) || 'Home'));
    }
    function openItem(name) {
      const p = FS.join(cwd, name), n = FS.get(p); if (!n) return;
      if (n.t === 'd') { cwd = p; sel = null; render(); return; }
      if (FS.isImage(n)) { viewImage(name, n.d); return; }
      if (n.b) { download(name); return; }
      OS.WM.open('code', { path: p });
    }
    function viewImage(name, src) {
      const im = new Image(); im.src = src; im.className = 'fm-img';
      OS.modal({ title: name, body: im, buttons: [{ label: 'Close', primary: true, value: true }], width: 560 });
    }
    function download(name) {
      const n = FS.get(FS.join(cwd, name)); if (!n || n.t !== 'f') return;
      let a = el('a'), url;
      if (/^data:/.test(n.d)) url = n.d; else url = URL.createObjectURL(new Blob([n.d], { type: 'text/plain' }));
      a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      if (url.startsWith('blob:')) setTimeout(() => URL.revokeObjectURL(url), 2000);
    }
    async function newFolder() { const n = await OS.prompt('New folder', 'New folder', 'Create'); if (!n || !FS.validName(n.trim())) return; const p = FS.join(cwd, FS.unique(cwd, n.trim())); FS.mkdir(p); sel = FS.base(p); render(); }
    async function newFile() { const n = await OS.prompt('New file', 'untitled.txt', 'Create'); if (!n || !FS.validName(n.trim())) return; const nm = FS.unique(cwd, n.trim()); if (FS.write(FS.join(cwd, nm), '')) { sel = nm; render(); } }
    async function rename() { if (!sel) return; const n = await OS.prompt('Rename', sel, 'Rename'); if (!n || !FS.validName(n.trim()) || n.trim() === sel) return; if (!FS.mv(FS.join(cwd, sel), FS.join(cwd, n.trim()))) OS.toast('Could not rename (name already used?)'); else sel = n.trim(); render(); }
    async function del() { if (!sel) return; if (await OS.confirm('Delete "' + sel + '"?', 'This cannot be undone.', 'Delete', true)) { FS.rm(FS.join(cwd, sel)); sel = null; render(); } }
    function addFiles(files) {
      Array.from(files).forEach(f => {
        const ext = FS.ext(f.name), isText = f.type.startsWith('text/') || TEXT_EXT.includes(ext);
        if (f.size > 2.5e6) { OS.toast(f.name + ' is too large (2.5 MB max)'); return; }
        const fr = new FileReader();
        fr.onload = () => { const nm = FS.unique(cwd, f.name); FS.write(FS.join(cwd, nm), fr.result, isText ? {} : { b: true }); render(); };
        if (isText) fr.readAsText(f); else fr.readAsDataURL(f);
      });
    }
    root.addEventListener('click', e => {
      const pb = e.target.closest('[data-p]'); if (pb) { cwd = pb.dataset.p; sel = null; render(); return; }
      const ab = e.target.closest('[data-a]'); if (ab && !ab.disabled) {
        ({ up() { cwd = '/' + FS.dir(cwd); sel = null; render(); }, nd: newFolder, nf: newFile, upl() { up.click(); }, ren: rename, del, dl() { sel && download(sel); } })[ab.dataset.a](); return;
      }
      const row = e.target.closest('.fm-row'); if (row) { sel = row.dataset.n; $$('.fm-row', list).forEach(r => r.classList.toggle('sel', r === row)); foot.textContent = sel + ' selected'; $$('[data-a=ren],[data-a=dl],[data-a=del]', bar).forEach(b => b.disabled = false); }
      else if (e.target.closest('.fm-list')) { sel = null; render(); }
    });
    root.addEventListener('dblclick', e => { const row = e.target.closest('.fm-row'); if (row) openItem(row.dataset.n); });
    list.addEventListener('keydown', e => {
      if (e.key === 'Enter' && sel) openItem(sel); else if (e.key === 'F2') rename(); else if (e.key === 'Delete') del();
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { const names = FS.list(cwd).map(i => i.name); let i = names.indexOf(sel); i = e.key === 'ArrowDown' ? Math.min(names.length - 1, i + 1) : Math.max(0, i < 0 ? 0 : i - 1); sel = names[i]; e.preventDefault(); render(); list.focus(); }
    });
    up.addEventListener('change', () => { addFiles(up.files); up.value = ''; });
    root.addEventListener('dragover', e => { e.preventDefault(); root.classList.add('drop'); });
    root.addEventListener('dragleave', e => { if (e.target === root || !root.contains(e.relatedTarget)) root.classList.remove('drop'); });
    root.addEventListener('drop', e => { e.preventDefault(); root.classList.remove('drop'); if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files); });
    render();
    return { onArgs(a) { if (a.path) { cwd = a.path; sel = null; render(); } }, onFocus() { render(); } };
  }
};

/* ---------------- Sprout Code ---------------- */
A.code = {
  name: 'code', variant: 'dark', glyph: 'code', w: 920, h: 600, minW: 480, minH: 320,
  create(win, args) {
    const tabs = []; let cur = null, split = false;
    const root = el('div', 'ce'); win.body.appendChild(root);
    root.innerHTML = '<div class="ce-bar"><button data-a="new">' + OS.ico.plus + 'New</button><button data-a="open">' + OS.ico.folderOpen + 'Open</button><button data-a="save">' + OS.ico.save + 'Save</button><span class="osp"></span><button data-a="run" class="run">' + OS.ico.play + 'Run</button></div><div class="ce-tabs"></div><div class="ce-body"><div class="ce-ed"><pre class="ce-gut" aria-hidden="true">1</pre><textarea class="ce-ta" spellcheck="false" wrap="off" autocapitalize="off" autocomplete="off"></textarea></div><div class="ce-out" hidden></div></div><div class="ce-stat"><span class="pos">Ln 1, Col 1</span><span class="osp"></span><span class="lang"></span></div>';
    const tabsEl = $('.ce-tabs', root), ta = $('.ce-ta', root), gut = $('.ce-gut', root), outEl = $('.ce-out', root), body = $('.ce-body', root), pos = $('.pos', root), langEl = $('.lang', root);
    let iframe = null, lines = 0;
    function untitled() { let n = 1; while (tabs.some(t => t.name === 'untitled-' + n + '.txt')) n++; return 'untitled-' + n + '.txt'; }
    function addTab(path) {
      let t = path && tabs.find(x => x.path === path); if (t) return select(t);
      t = path ? { path, name: FS.base(path), text: FS.read(path) || '', saved: FS.read(path) || '' } : { path: null, name: untitled(), text: '', saved: '' };
      tabs.push(t); select(t);
    }
    function select(t) { if (cur) cur.text = ta.value; cur = t; ta.value = t.text; renderTabs(); gutter(true); status(); ta.focus(); }
    function dirty(t) { return t.text !== t.saved || (!t.path && t.text.length > 0); }
    function renderTabs() {
      if (cur) cur.text = ta.value;
      tabsEl.innerHTML = tabs.map((t, i) => '<div class="ce-tab' + (t === cur ? ' sel' : '') + '" data-i="' + i + '"><span>' + esc(t.name) + (dirty(t) ? ' •' : '') + '</span><button data-x="' + i + '" aria-label="Close tab">×</button></div>').join('');
      win.setTitle((cur ? cur.name : 'Sprout Code') + ' — Sprout Code');
    }
    function gutter(force) { const n = ta.value.split('\n').length; if (force || n !== lines) { lines = n; let s = ''; for (let i = 1; i <= n; i++) s += i + '\n'; gut.textContent = s; } gut.scrollTop = ta.scrollTop; }
    function status() {
      const v = ta.value.slice(0, ta.selectionStart).split('\n'); pos.textContent = 'Ln ' + v.length + ', Col ' + (v[v.length - 1].length + 1);
      const ext = cur ? FS.ext(cur.name) : ''; langEl.textContent = ({ js: 'JavaScript', html: 'HTML', htm: 'HTML', css: 'CSS', json: 'JSON', md: 'Markdown', py: 'Python' })[ext] || 'Plain text';
    }
    async function save(as) {
      if (!cur) return false; cur.text = ta.value;
      if (!cur.path || as) {
        const n = await OS.prompt('Save as', cur.name, 'Save', 'File name (saved in /Documents)'); if (!n || !FS.validName(n.trim())) return false;
        const p = '/Documents/' + n.trim();
        if (FS.get(p) && p !== cur.path && !(await OS.confirm('Replace file?', n + ' already exists.', 'Replace', true))) return false;
        if (!FS.mkdir('/Documents') || !FS.write(p, cur.text)) { OS.toast('Could not save'); return false; }
        cur.path = p; cur.name = n.trim();
      } else if (!FS.write(cur.path, cur.text)) { OS.toast('Could not save'); return false; }
      cur.saved = cur.text; renderTabs(); OS.toast('Saved ' + cur.name); return true;
    }
    async function openDlg() {
      const files = []; (function walk(p) { FS.list(p).forEach(i => { const q = FS.join(p, i.name); if (i.node.t === 'd') walk(q); else if (!i.node.b && !FS.isImage(i.node)) files.push(q); }); })('/');
      const box = el('div', 'ce-pick', files.length ? files.map(f => '<button data-f="' + esc(f) + '">' + OS.ico.doc + esc(f) + '</button>').join('') : '<p class="omp">No text files yet.</p>');
      let closeFn; box.addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (b) { addTab(b.dataset.f); closeFn(true); } });
      await OS.modal({ title: 'Open file', body: box, buttons: [{ label: 'Cancel', value: false }], width: 420, ready(m, c) { closeFn = c; } });
    }
    function run() {
      if (!cur) return; cur.text = ta.value; const ext = FS.ext(cur.name), code = cur.text;
      outEl.hidden = false; outEl.innerHTML = '';
      const head = el('div', 'ce-oh', '<b>' + (ext === 'html' || ext === 'htm' ? 'Preview' : 'Output') + '</b><button data-c="1">Close</button>'); outEl.appendChild(head);
      head.querySelector('button').onclick = () => { outEl.hidden = true; iframe = null; };
      iframe = el('iframe', 'ce-if'); iframe.setAttribute('sandbox', 'allow-scripts allow-modals');
      let doc;
      if (ext === 'html' || ext === 'htm') doc = code;
      else if (ext === 'js') doc = '<!doctype html><body style="font:13px ui-monospace,monospace;margin:10px;white-space:pre-wrap"><script>' +
        'var __o=document.body;function __p(c,a){var d=document.createElement("div");d.style.color=c;d.textContent=a.map(function(x){try{return typeof x==="object"?JSON.stringify(x):String(x)}catch(e){return String(x)}}).join(" ");__o.appendChild(d)}' +
        'console.log=function(){__p("#222",[].slice.call(arguments))};console.error=function(){__p("#c0392b",[].slice.call(arguments))};window.onerror=function(m,s,l){__p("#c0392b",["Error: "+m+" (line "+l+")"])};' +
        'try{(0,eval)(' + JSON.stringify(code).replace(/</g, '\\u003c') + ')}catch(e){__p("#c0392b",["Error: "+e.message])}<\/script></body>';
      else if (ext === 'md' || ext === 'txt' || ext === 'css' || ext === 'json') doc = '<!doctype html><body style="font:14px system-ui;margin:14px;white-space:pre-wrap">' + esc(code);
      else doc = '<!doctype html><body style="font:14px system-ui;margin:14px;white-space:pre-wrap">' + esc(code);
      iframe.srcdoc = doc; outEl.appendChild(iframe); body.classList.add('split');
    }
    root.addEventListener('click', async e => {
      const b = e.target.closest('[data-a]');
      if (b) { ({ new() { addTab(null); }, open: openDlg, save: () => save(false), run })[b.dataset.a](); return; }
      const x = e.target.closest('[data-x]');
      if (x) { e.stopPropagation(); await closeTab(+x.dataset.x); return; }
      const t = e.target.closest('.ce-tab'); if (t) select(tabs[+t.dataset.i]);
    });
    async function closeTab(i) {
      const t = tabs[i]; if (!t) return;
      if (t === cur) t.text = ta.value;
      if (dirty(t) && (t.path || t.text) && !(await OS.confirm('Discard changes?', t.name + ' has unsaved changes.', 'Discard', true))) return;
      tabs.splice(i, 1);
      if (t === cur) { cur = null; if (tabs.length) select(tabs[Math.min(i, tabs.length - 1)]); else { addTab(null); } } else renderTabs();
    }
    outEl.addEventListener('click', e => { if (e.target.closest('[data-c]')) body.classList.remove('split'); });
    ta.addEventListener('input', () => { gutter(); renderTabs(); status(); });
    ta.addEventListener('scroll', () => { gut.scrollTop = ta.scrollTop; });
    ta.addEventListener('keyup', status); ta.addEventListener('click', status);
    ta.addEventListener('keydown', e => {
      if (e.key === 'Tab') {
        e.preventDefault(); const s = ta.selectionStart, en = ta.selectionEnd;
        ta.value = ta.value.slice(0, s) + '  ' + ta.value.slice(en); ta.selectionStart = ta.selectionEnd = s + 2; ta.dispatchEvent(new Event('input'));
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); save(false); }
      else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(); }
      else if (e.key === 'Enter') {
        const s = ta.selectionStart, ln = ta.value.slice(0, s).split('\n').pop(), ind = /^\s*/.exec(ln)[0] + (/[{(\[]\s*$/.test(ln) ? '  ' : '');
        e.preventDefault(); ta.value = ta.value.slice(0, s) + '\n' + ind + ta.value.slice(ta.selectionEnd); ta.selectionStart = ta.selectionEnd = s + 1 + ind.length; ta.dispatchEvent(new Event('input'));
      }
    });
    void split;
    if (args.path) addTab(args.path); else addTab(null);
    return {
      onArgs(a) { if (a.path) addTab(a.path); },
      onFocus() { if (cur) ta.focus(); },
      onClose() { cur && (cur.text = ta.value); if (tabs.some(dirty)) { OS.confirm('Close Sprout Code?', 'You have unsaved changes.', 'Close', true).then(ok => { if (ok) { tabs.forEach(t => t.saved = t.text); win.close(); } }); return false; } }
    };
  }
};

/* ---------------- Terminal ---------------- */
A.terminal = {
  name: 'terminal', variant: 'dark', glyph: 'terminal', w: 740, h: 470, minW: 360, minH: 240,
  create(win, args) {
    const root = el('div', 'tm'); win.body.appendChild(root);
    root.innerHTML = '<div class="tm-out" tabindex="-1"></div><div class="tm-line"><span class="tm-ps"></span><input class="tm-in" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Terminal input"></div>';
    const out = $('.tm-out', root), inp = $('.tm-in', root), ps = $('.tm-ps', root);
    let cwd = '/', hist = [], hi = 0;
    const user = () => (OS.S.user.name || 'sprout').toLowerCase().replace(/[^a-z0-9]+/g, '') || 'sprout';
    const prompt = () => { ps.textContent = user() + '@sproutos:' + (cwd === '/' ? '~' : cwd) + '$'; };
    function print(t, cls) { const d = el('div', 'tm-l ' + (cls || '')); d.textContent = t; out.appendChild(d); out.scrollTop = out.scrollHeight; }
    function html(h) { const d = el('div', 'tm-l'); d.innerHTML = h; out.appendChild(d); out.scrollTop = out.scrollHeight; }
    const P = p => FS.norm(cwd, p);
    const need = (a, n, u) => { if (a.length < n) { print('usage: ' + u, 'err'); return false; } return true; };
    function tree(p, pre, lines) { FS.list(p).forEach((i, k, arr) => { const last = k === arr.length - 1; lines.push(pre + (last ? '└── ' : '├── ') + i.name + (i.node.t === 'd' ? '/' : '')); if (i.node.t === 'd') tree(FS.join(p, i.name), pre + (last ? '    ' : '│   '), lines); }); }
    const games = () => (window.SproutOS ? window.SproutOS.catalog.list : []).filter(g => g.builtin !== false);
    const CMD = {
      help() { print('Commands:\n  ls [-l] [dir]    cd <dir>    pwd    cat <file>    echo <text> [> file]\n  mkdir <dir>      touch <file>    rm [-r] <path>    mv <a> <b>    cp <a> <b>    tree\n  edit <file>      open <app>      play <game>    games    apps\n  theme light|dark    accent <name>    wallpaper <name>    lang <code>\n  calc <expr>      date    whoami    uname    neofetch    history    clear    lock    exit'); },
      ls(a) { const l = a.includes('-l'); const t = a.filter(x => x[0] !== '-')[0]; const p = P(t || '.'); const n = FS.get(p); if (!n) return print('ls: no such file or directory: ' + (t || '.'), 'err'); if (n.t === 'f') return print(FS.base(p)); const items = FS.list(p); if (!items.length) return; if (l) print(items.map(i => (i.node.t === 'd' ? 'd' : '-') + '  ' + String(i.node.t === 'd' ? '-' : FS.size(i.node)).padStart(8) + '  ' + i.name + (i.node.t === 'd' ? '/' : '')).join('\n')); else print(items.map(i => i.name + (i.node.t === 'd' ? '/' : '')).join('   ')); },
      cd(a) { const p = P(a[0] || '/'); const n = FS.get(p); if (!n || n.t !== 'd') return print('cd: no such directory: ' + (a[0] || ''), 'err'); cwd = p; prompt(); },
      pwd() { print(cwd); },
      cat(a) { if (!need(a, 1, 'cat <file>')) return; a.forEach(f => { const n = FS.get(P(f)); if (!n) print('cat: ' + f + ': no such file', 'err'); else if (n.t === 'd') print('cat: ' + f + ': is a directory', 'err'); else if (n.b || FS.isImage(n)) print('cat: ' + f + ': binary file', 'err'); else print(n.d); }); },
      mkdir(a) { if (!need(a, 1, 'mkdir <dir>')) return; a.forEach(d => { if (FS.get(P(d))) print('mkdir: ' + d + ': already exists', 'err'); else if (!FS.get('/' + FS.dir(P(d)))) print('mkdir: parent does not exist', 'err'); else FS.mkdir(P(d)); }); },
      touch(a) { if (!need(a, 1, 'touch <file>')) return; a.forEach(f => { if (!FS.get(P(f))) { if (!FS.write(P(f), '')) print('touch: cannot create ' + f, 'err'); } }); },
      rm(a) { const r = a.includes('-r') || a.includes('-rf'); const t = a.filter(x => x[0] !== '-'); if (!need(t, 1, 'rm [-r] <path>')) return; t.forEach(f => { const n = FS.get(P(f)); if (!n) print('rm: ' + f + ': no such file', 'err'); else if (n.t === 'd' && !r) print('rm: ' + f + ': is a directory (use -r)', 'err'); else if (!FS.rm(P(f))) print('rm: cannot remove ' + f, 'err'); }); if (!FS.get(cwd)) { cwd = '/'; prompt(); } },
      mv(a) { if (!need(a, 2, 'mv <from> <to>')) return; let to = P(a[1]); const tn = FS.get(to); if (tn && tn.t === 'd') to = FS.join(to, FS.base(P(a[0]))); if (!FS.mv(P(a[0]), to)) print('mv: failed', 'err'); },
      cp(a) { if (!need(a, 2, 'cp <from> <to>')) return; let to = P(a[1]); const tn = FS.get(to); if (tn && tn.t === 'd') to = FS.join(to, FS.base(P(a[0]))); if (!FS.cp(P(a[0]), to)) print('cp: failed', 'err'); },
      tree() { const l = [cwd === '/' ? '~' : cwd]; tree(cwd, '', l); print(l.join('\n')); },
      edit(a) { if (!need(a, 1, 'edit <file>')) return; const p = P(a[0]); if (!FS.get(p) && !FS.write(p, '')) return print('edit: cannot create file', 'err'); OS.WM.open('code', { path: p }); },
      open(a) { if (!need(a, 1, 'open <app|file>')) return; const k = a[0].toLowerCase(); const id = Object.keys(A).find(x => x === k || OS.t(x).toLowerCase() === k || (A[x].name || '').toLowerCase() === k); if (id && (id !== 'calculator' && id !== 'notes' && id !== 'paint' && id !== 'clock' || OS.S.installed.includes(id))) { OS.launch(id); return; } if (id) return print(k + ' is not installed — try: store', 'err'); const n = FS.get(P(a[0])); if (!n) return print('open: no app or file named ' + a[0], 'err'); n.t === 'd' ? OS.WM.open('files', { path: P(a[0]) }) : OS.WM.open('code', { path: P(a[0]) }); },
      apps() { print(Object.keys(A).filter(k => !A[k].alias && (!STORE[k] || OS.S.installed.includes(k))).join('   ')); },
      games() { const g = games(); print(g.map(x => x.id).join('  ') || 'No games yet'); print('\n' + g.length + ' games — play <id>'); },
      play(a) { if (!need(a, 1, 'play <game id>')) return; const q = a.join(' ').toLowerCase(); const g = games().find(x => x.id === q || (x.title || '').toLowerCase() === q) || games().find(x => (x.title || '').toLowerCase().includes(q)); if (!g) return print('play: no game matching "' + q + '" (try: games)', 'err'); OS.WM.open('games', { url: 'sprout://play/' + g.id }); print('Launching ' + g.title + '…'); },
      theme(a) { if (!['light', 'dark'].includes(a[0])) return print('usage: theme light|dark  (now: ' + OS.S.theme + ')', 'err'); OS.S.theme = a[0]; if (a[0] === 'dark' && OS.S.wall === 'live') OS.S.wall = 'night'; if (a[0] === 'light' && OS.S.wall === 'night') OS.S.wall = 'live'; OS.save(); OS.apply(); },
      accent(a) { const n = (a[0] || '').toLowerCase(); const c = OS.ACCENTS.find(x => x[1].toLowerCase() === n); if (!c) return print('usage: accent ' + OS.ACCENTS.map(x => x[1].toLowerCase()).join('|'), 'err'); OS.S.accent = c[0]; OS.save(); OS.apply(); },
      wallpaper(a) { const k = (a[0] || '').toLowerCase(); if (!OS.WALLS[k]) return print('usage: wallpaper ' + Object.keys(OS.WALLS).join('|'), 'err'); OS.S.wall = k; OS.save(); OS.apply(); },
      lang(a) { if (!OS.LANGS.some(l => l[0] === a[0])) return print('usage: lang ' + OS.LANGS.map(l => l[0]).join('|'), 'err'); OS.S.lang = a[0]; OS.save(); OS.apply(); OS.emit('lang'); },
      calc(a) { if (!need(a, 1, 'calc <expression>')) return; try { print(String(+OS.evalExpr(a.join(' ')).toPrecision(12))); } catch (e) { print('calc: ' + e.message, 'err'); } },
      date() { print(OS.fmtDate(new Date(), true) + ' ' + OS.fmtTime(new Date(), true) + ' (' + OS.tz() + ')'); },
      whoami() { print(OS.S.user.name || 'sprout'); },
      uname() { print('SproutOS 2.0 (browser) ' + navigator.platform); },
      neofetch() { print('      _/|\\_       ' + user() + '@sproutos\n    _/ \\|/ \\_     -----------------\n   /__  |  __\\    OS: SproutOS 2.0\n      \\ | /       Theme: ' + OS.S.theme + '\n       \\|/        Accent: ' + OS.S.accent + '\n     ___|___      Games: ' + games().length + ' built-in\n    (_______)     Files: ' + Object.keys(FS.root().c).length + ' folders'); },
      history() { print(hist.map((h, i) => (i + 1) + '  ' + h).join('\n')); },
      clear() { out.innerHTML = ''; },
      lock() { OS.lock && OS.lock(); },
      exit() { win.close(); },
      store() { OS.WM.open('store'); }
    };
    function tokens(s) { const r = []; const re = /"([^"]*)"|'([^']*)'|(\S+)/g; let m; while ((m = re.exec(s))) r.push(m[1] != null ? m[1] : m[2] != null ? m[2] : m[3]); return r; }
    function exec(line) {
      html('<span class="tm-ps">' + esc(ps.textContent) + '</span> ' + esc(line));
      const s = line.trim(); if (!s) return;
      hist.push(s); hi = hist.length;
      let redir = null, text = s;
      const m = /^(echo\s+.*?)\s*(>>?)\s*(\S+)\s*$/.exec(s);
      if (m) { text = m[1]; redir = { op: m[2], file: m[3] }; }
      const t = tokens(text); const cmd = t.shift().toLowerCase();
      if (cmd === 'echo') {
        const msg = t.join(' ');
        if (redir) { const p = P(redir.file); const ex = FS.read(p); if (!FS.write(p, redir.op === '>>' && ex != null ? ex + '\n' + msg : msg)) print('echo: cannot write ' + redir.file, 'err'); } else print(msg);
        return;
      }
      if (!CMD[cmd]) return print(cmd + ': command not found — type "help"', 'err');
      try { CMD[cmd](t); } catch (e) { print(cmd + ': ' + e.message, 'err'); }
    }
    inp.addEventListener('keydown', e => {
      if (e.key === 'Enter') { const v = inp.value; inp.value = ''; exec(v); prompt(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); if (hi > 0) inp.value = hist[--hi]; }
      else if (e.key === 'ArrowDown') { e.preventDefault(); if (hi < hist.length - 1) inp.value = hist[++hi]; else { hi = hist.length; inp.value = ''; } }
      else if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); out.innerHTML = ''; }
      else if (e.key === 'Tab') {
        e.preventDefault(); const v = inp.value, parts = v.split(/\s+/);
        if (parts.length === 1) { const c = Object.keys(CMD).filter(k => k.startsWith(parts[0])); if (c.length === 1) inp.value = c[0] + ' '; else if (c.length > 1) print(c.join('  ')); }
        else {
          const last = parts[parts.length - 1], di = last.lastIndexOf('/'), dir = P(di >= 0 ? last.slice(0, di + 1) || '/' : '.'), base = di >= 0 ? last.slice(di + 1) : last;
          const c = FS.list(dir).filter(i => i.name.startsWith(base)); if (c.length === 1) { parts[parts.length - 1] = last.slice(0, di + 1) + c[0].name + (c[0].node.t === 'd' ? '/' : ''); inp.value = parts.join(' '); } else if (c.length > 1) print(c.map(i => i.name).join('  '));
        }
      }
    });
    root.addEventListener('pointerdown', e => { if (!window.getSelection().toString() && e.target.closest('.tm-out,.tm-line')) setTimeout(() => inp.focus(), 0); });
    root.addEventListener('click', () => { if (!window.getSelection().toString()) inp.focus(); });
    html('<b>SproutOS Terminal</b> — type <code>help</code> to see what you can do.');
    prompt(); setTimeout(() => inp.focus(), 40);
    return { onFocus() { inp.focus(); } };
  }
};

/* ---------------- Store + installable apps ---------------- */
const STORE = {
  calculator: { desc: 'Scientific calculator with keyboard support and history.' },
  notes: { desc: 'Quick notes saved as text files in /Documents/Notes.' },
  paint: { desc: 'Sketch with brushes and colors, then save PNGs to Pictures.' },
  clock: { desc: 'Stopwatch, countdown timer and world clock.' }
};
OS.STORE = STORE;
A.store = {
  name: 'store', variant: 'accent', glyph: 'store', w: 760, h: 540, minW: 420, minH: 320, single: true,
  create(win) {
    const root = el('div', 'st'); win.body.appendChild(root);
    let q = '';
    function render() {
      const ids = Object.keys(STORE).filter(k => !q || (OS.t(k) + ' ' + STORE[k].desc).toLowerCase().includes(q));
      root.innerHTML = '<div class="st-hero"><div><h2>Sprout Store</h2><p>Free, tiny apps that run right here in SproutOS. Everything installs instantly and stays on this device.</p></div><input class="oinp" placeholder="Search apps…" value="' + esc(q) + '"></div><div class="st-grid">' + (ids.length ? ids.map(k => {
        const inst = OS.S.installed.includes(k);
        return '<div class="st-card">' + OS.tile(k, 56) + '<div class="stt"><b>' + esc(OS.t(k)) + '</b><p>' + esc(STORE[k].desc) + '</p></div><div class="sta">' + (inst ? '<button class="obtn pri" data-o="' + k + '">Open</button><button class="obtn" data-r="' + k + '">Remove</button>' : '<button class="obtn pri" data-i="' + k + '">Install</button>') + '</div></div>';
      }).join('') : '<p class="omp">No apps match.</p>') + '</div>';
      const s = $('input', root); s.addEventListener('input', () => { q = s.value.toLowerCase(); const p = s.selectionStart; render(); const n = $('input', root); n.focus(); n.setSelectionRange(p, p); });
    }
    root.addEventListener('click', e => {
      const i = e.target.closest('[data-i]'), r = e.target.closest('[data-r]'), o = e.target.closest('[data-o]');
      if (i) { OS.install(i.dataset.i); render(); } else if (r) { OS.uninstall(r.dataset.r); render(); } else if (o) OS.launch(o.dataset.o);
    });
    OS.on('lang', render);
    render();
  }
};
OS.install = id => { if (!STORE[id] || OS.S.installed.includes(id)) return; OS.S.installed.push(id); OS.save(); OS.emit('apps'); OS.toast(OS.t(id) + ' installed'); };
OS.uninstall = id => { OS.S.installed = OS.S.installed.filter(x => x !== id); OS.save(); const w = OS.WM.wins.find(x => x.app === id); if (w) OS.WM.close(w); OS.emit('apps'); OS.toast(OS.t(id) + ' removed'); };
OS.launch = (id, args) => { const a = A[id]; if (!a) return; if (a.open) a.open(args); else OS.WM.open(id, args); };

/* ---- Calculator ---- */
A.calculator = {
  name: 'calculator', variant: 'accent', glyph: 'calculator', w: 330, h: 520, minW: 290, minH: 440, single: true,
  create(win) {
    const root = el('div', 'calc'); win.body.appendChild(root);
    root.innerHTML = '<div class="c-hist"></div><div class="c-expr"></div><div class="c-res">0</div><div class="c-keys">' +
      ['AC', '(', ')', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '0', '.', '⌫', '='].map(k => '<button data-k="' + k + '" class="' + (/[÷×−+=]/.test(k) ? 'op' : k === 'AC' || k === '⌫' ? 'fn' : '') + (k === '=' ? ' eq' : '') + '">' + k + '</button>').join('') + '</div>';
    const ex = $('.c-expr', root), rs = $('.c-res', root), hs = $('.c-hist', root); let s = '', hist = [];
    const show = () => { ex.textContent = s; try { if (s) rs.textContent = fmt(OS.evalExpr(s)); else rs.textContent = '0'; } catch (e) { /* incomplete */ } };
    const fmt = v => String(+v.toPrecision(12));
    function press(k) {
      if (k === 'AC') s = ''; else if (k === '⌫') s = s.slice(0, -1);
      else if (k === '=') { try { const v = fmt(OS.evalExpr(s)); hist.unshift(s + ' = ' + v); hist = hist.slice(0, 3); hs.innerHTML = hist.map(esc).join('<br>'); s = v; rs.textContent = v; ex.textContent = ''; return; } catch (e) { rs.textContent = 'Error'; return; } }
      else s += k;
      show();
    }
    root.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) press(b.dataset.k); });
    root.tabIndex = 0;
    root.addEventListener('keydown', e => {
      const m = { '*': '×', '/': '÷', '-': '−', Enter: '=', '=': '=', Backspace: '⌫', Escape: 'AC', Delete: 'AC' };
      let k = m[e.key] || e.key; if (/^[0-9.+()]$/.test(k) || '×÷−=⌫AC'.includes(k) && k.length <= 2) { e.preventDefault(); press(k); }
    });
    setTimeout(() => root.focus(), 40);
    return { onFocus() { root.focus(); } };
  }
};

/* ---- Notes ---- */
A.notes = {
  name: 'notes', variant: 'cream', glyph: 'notes', w: 700, h: 470, minW: 420, minH: 280, single: true,
  create(win) {
    FS.mkdir('/Documents/Notes');
    const root = el('div', 'nt'); win.body.appendChild(root);
    root.innerHTML = '<aside><button class="obtn pri" data-a="new">' + OS.ico.plus + ' New note</button><div class="nt-list"></div></aside><section><input class="nt-title oinp" placeholder="Title"><textarea class="nt-body" placeholder="Start typing…"></textarea><div class="nt-foot"><span class="nt-st"></span><button class="obtn dng" data-a="del">Delete</button></div></section>';
    const list = $('.nt-list', root), title = $('.nt-title', root), body = $('.nt-body', root), st = $('.nt-st', root);
    let cur = null, tmr = 0;
    const dir = '/Documents/Notes';
    function files() { return FS.list(dir).filter(i => i.node.t === 'f').sort((a, b) => (b.node.m || 0) - (a.node.m || 0)); }
    function renderList() { list.innerHTML = files().map(i => '<button class="' + (i.name === cur ? 'sel' : '') + '" data-n="' + esc(i.name) + '"><b>' + esc(i.name.replace(/\.txt$/, '')) + '</b><small>' + esc((i.node.d || '').split('\n')[0].slice(0, 40) || 'Empty') + '</small></button>').join('') || '<p class="omp">No notes yet.</p>'; }
    function open(n) { flush(); cur = n; const node = FS.get(dir + '/' + n); title.value = n.replace(/\.txt$/, ''); body.value = node ? node.d : ''; title.disabled = body.disabled = !node; renderList(); }
    function flush() {
      clearTimeout(tmr); if (!cur) return;
      const nm = (title.value.trim() || 'Untitled').replace(/[\/\\]/g, '-') + '.txt';
      if (nm !== cur) { const target = FS.get(dir + '/' + nm) ? FS.unique(dir, nm) : nm; if (FS.mv(dir + '/' + cur, dir + '/' + target)) cur = target; }
      FS.write(dir + '/' + cur, body.value); st.textContent = 'Saved'; renderList();
    }
    function sched() { st.textContent = 'Saving…'; clearTimeout(tmr); tmr = setTimeout(flush, 600); }
    root.addEventListener('click', e => {
      const n = e.target.closest('[data-n]'); if (n) { open(n.dataset.n); return; }
      const a = e.target.closest('[data-a]'); if (!a) return;
      if (a.dataset.a === 'new') { flush(); const nm = FS.unique(dir, 'Untitled.txt'); FS.write(dir + '/' + nm, ''); open(nm); title.focus(); title.select(); }
      else if (a.dataset.a === 'del' && cur) OS.confirm('Delete note?', cur, 'Delete', true).then(ok => { if (ok) { FS.rm(dir + '/' + cur); cur = null; const f = files(); if (f.length) open(f[0].name); else { title.value = body.value = ''; title.disabled = body.disabled = true; renderList(); } } });
    });
    title.addEventListener('input', sched); body.addEventListener('input', sched);
    if (!files().length) { FS.write(dir + '/Welcome.txt', 'Jot things down here. Notes save automatically.'); }
    open(files()[0].name);
    return { onClose() { flush(); }, destroy() { flush(); } };
  }
};

/* ---- Paint ---- */
A.paint = {
  name: 'paint', variant: 'accent', glyph: 'paint', w: 820, h: 580, minW: 420, minH: 360, single: true,
  create(win) {
    const root = el('div', 'pt'); win.body.appendChild(root);
    const colors = ['#1b1b1b', '#ffffff', '#c0392b', '#e67e22', '#f1c40f', '#27ae60', '#16a085', '#2980b9', '#8e44ad', '#e84393', '#8d5a2b', '#7f8c8d'];
    root.innerHTML = '<div class="pt-bar"><div class="pt-col">' + colors.map(c => '<button style="background:' + c + '" data-c="' + c + '" aria-label="' + c + '"></button>').join('') + '<input type="color" value="#1b1b1b" aria-label="Custom color"></div><label class="pt-sz">Size <input type="range" min="1" max="48" value="6"></label><button data-a="pen" class="on">Pen</button><button data-a="eraser">' + OS.ico.eraser + 'Eraser</button><button data-a="undo">' + OS.ico.undo + 'Undo</button><button data-a="clear">Clear</button><span class="osp"></span><button data-a="save" class="obtn pri">' + OS.ico.save + 'Save to Pictures</button></div><div class="pt-wrap"><canvas width="1200" height="800"></canvas></div>';
    const cv = $('canvas', root), g = cv.getContext('2d'), wrap = $('.pt-wrap', root);
    g.fillStyle = '#fff'; g.fillRect(0, 0, 1200, 800); g.lineCap = g.lineJoin = 'round';
    let color = '#1b1b1b', size = 6, tool = 'pen', drawing = false, last = null, undo = [];
    const snap = () => { try { undo.push(g.getImageData(0, 0, 1200, 800)); if (undo.length > 15) undo.shift(); } catch (e) { } };
    const pt = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * 1200 / r.width, y: (e.clientY - r.top) * 800 / r.height }; };
    function fit() { const w = wrap.clientWidth - 24, h = wrap.clientHeight - 24; const s = Math.max(.1, Math.min(w / 1200, h / 800)); cv.style.width = 1200 * s + 'px'; cv.style.height = 800 * s + 'px'; }
    cv.addEventListener('pointerdown', e => { snap(); drawing = true; last = pt(e); cv.setPointerCapture(e.pointerId); stroke(last, last); });
    cv.addEventListener('pointermove', e => { if (!drawing) return; const p = pt(e); stroke(last, p); last = p; });
    const stop = () => { drawing = false; };
    cv.addEventListener('pointerup', stop); cv.addEventListener('pointercancel', stop);
    function stroke(a, b) { g.strokeStyle = tool === 'eraser' ? '#fff' : color; g.lineWidth = size * (tool === 'eraser' ? 2 : 1); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x + .01, b.y + .01); g.stroke(); }
    root.addEventListener('click', e => {
      const c = e.target.closest('[data-c]'); if (c) { color = c.dataset.c; tool = 'pen'; mark(); return; }
      const a = e.target.closest('[data-a]'); if (!a) return;
      ({ pen() { tool = 'pen'; mark(); }, eraser() { tool = 'eraser'; mark(); }, undo() { const s = undo.pop(); if (s) g.putImageData(s, 0, 0); }, clear() { snap(); g.fillStyle = '#fff'; g.fillRect(0, 0, 1200, 800); },
        save() { const nm = FS.unique('/Pictures', 'paint.png'); FS.mkdir('/Pictures'); if (FS.write('/Pictures/' + nm, cv.toDataURL('image/png'))) OS.toast('Saved ' + nm + ' to Pictures'); } })[a.dataset.a]();
    });
    function mark() { $$('[data-a=pen],[data-a=eraser]', root).forEach(b => b.classList.toggle('on', b.dataset.a === tool)); }
    $('input[type=color]', root).addEventListener('input', e => { color = e.target.value; tool = 'pen'; mark(); });
    $('input[type=range]', root).addEventListener('input', e => { size = +e.target.value; });
    const ro = new ResizeObserver(fit); ro.observe(wrap); fit();
    return { destroy() { ro.disconnect(); } };
  }
};

/* ---- Clock ---- */
A.clock = {
  name: 'clock', variant: 'dark', glyph: 'clock', w: 420, h: 480, minW: 340, minH: 380, single: true,
  create(win) {
    const root = el('div', 'ck'); win.body.appendChild(root);
    root.innerHTML = '<div class="ck-tabs"><button class="sel" data-t="sw">Stopwatch</button><button data-t="tm">Timer</button><button data-t="wc">World</button></div><div class="ck-pane"></div>';
    const pane = $('.ck-pane', root); let tab = 'sw', raf = 0, iv = 0;
    const sw = { run: false, t0: 0, acc: 0, laps: [] };
    const tm = { run: false, end: 0, left: 5 * 60 * 1000, total: 5 * 60 * 1000 };
    const f = ms => { const t = Math.max(0, ms); const m = Math.floor(t / 60000), s = Math.floor(t / 1000) % 60, c = Math.floor(t / 10) % 100; return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') + '.' + String(c).padStart(2, '0'); };
    const fm = ms => { const s = Math.ceil(ms / 1000); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
    function ring() { try { const ac = new (window.AudioContext || window.webkitAudioContext)(); [0, .25, .5].forEach(d => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 880; o.connect(g); g.connect(ac.destination); g.gain.value = .08; o.start(ac.currentTime + d); o.stop(ac.currentTime + d + .15); }); } catch (e) { } }
    function render() {
      cancelAnimationFrame(raf); clearInterval(iv);
      $$('.ck-tabs button', root).forEach(b => b.classList.toggle('sel', b.dataset.t === tab));
      if (tab === 'sw') {
        pane.innerHTML = '<div class="ck-big" id="sd">' + f(sw.acc + (sw.run ? performance.now() - sw.t0 : 0)) + '</div><div class="ck-btns"><button class="obtn pri" data-a="ss">' + (sw.run ? 'Stop' : 'Start') + '</button><button class="obtn" data-a="lap">Lap</button><button class="obtn" data-a="rs">Reset</button></div><div class="ck-laps">' + sw.laps.map((l, i) => '<div><span>Lap ' + (sw.laps.length - i) + '</span><b>' + f(l) + '</b></div>').join('') + '</div>';
        const d = $('#sd', pane); const tick = () => { if (sw.run) d.textContent = f(sw.acc + performance.now() - sw.t0); raf = requestAnimationFrame(tick); }; tick();
      } else if (tab === 'tm') {
        const left = tm.run ? tm.end - Date.now() : tm.left;
        pane.innerHTML = '<div class="ck-big" id="td">' + fm(left) + '</div><div class="ck-btns">' + [1, 5, 10, 25].map(m => '<button class="obtn" data-m="' + m + '">' + m + ' min</button>').join('') + '</div><div class="ck-btns"><button class="obtn pri" data-a="ts">' + (tm.run ? 'Pause' : 'Start') + '</button><button class="obtn" data-a="tr">Reset</button></div>';
        const d = $('#td', pane); iv = setInterval(() => { if (!tm.run) return; const l = tm.end - Date.now(); if (l <= 0) { tm.run = false; tm.left = tm.total; d.textContent = fm(tm.total); ring(); OS.toast('Timer finished'); render(); } else d.textContent = fm(l); }, 200);
      } else {
        const zs = [['Local', OS.tz()], ['New York', 'America/New_York'], ['London', 'Europe/London'], ['Paris', 'Europe/Paris'], ['Dubai', 'Asia/Dubai'], ['Tokyo', 'Asia/Tokyo'], ['Sydney', 'Australia/Sydney']];
        const draw = () => { pane.innerHTML = '<div class="ck-wc">' + zs.map(z => { let t; try { t = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: !OS.S.h24, timeZone: z[1] }); } catch (e) { t = '—'; } return '<div><span>' + z[0] + '</span><b>' + t + '</b></div>'; }).join('') + '</div>'; };
        draw(); iv = setInterval(draw, 5000);
      }
    }
    root.addEventListener('click', e => {
      const t = e.target.closest('[data-t]'); if (t) { tab = t.dataset.t; render(); return; }
      const m = e.target.closest('[data-m]'); if (m) { tm.total = tm.left = +m.dataset.m * 60000; tm.run = false; render(); return; }
      const a = e.target.closest('[data-a]'); if (!a) return; const k = a.dataset.a;
      if (k === 'ss') { if (sw.run) { sw.acc += performance.now() - sw.t0; sw.run = false; } else { sw.t0 = performance.now(); sw.run = true; } }
      else if (k === 'lap') { if (sw.run) sw.laps.unshift(sw.acc + performance.now() - sw.t0); }
      else if (k === 'rs') { sw.run = false; sw.acc = 0; sw.laps = []; }
      else if (k === 'ts') { if (tm.run) { tm.left = tm.end - Date.now(); tm.run = false; } else { tm.end = Date.now() + tm.left; tm.run = true; } }
      else if (k === 'tr') { tm.run = false; tm.left = tm.total; }
      render();
    });
    render();
    return { destroy() { cancelAnimationFrame(raf); clearInterval(iv); } };
  }
};

/* ---------------- Settings ---------------- */
A.settings = {
  name: 'settings', variant: 'accent2', glyph: 'settings', w: 900, h: 600, minW: 480, minH: 340, single: true,
  create(win, args) {
    const root = el('div', 'set'); win.body.appendChild(root);
    const SECS = [['personalization', 'personalization', 'p_sun'], ['accounts', 'accounts', 'user'], ['system', 'system', 'settings'], ['display', 'display', 'monitor'], ['sound', 'sound', 'volume'], ['network', 'network', 'wifi'], ['privacy', 'privacy', 'shield'], ['apps', 'apps', 'grid'], ['timelang', 'timelang', 'clock'], ['accessibility', 'accessibility', 'access'], ['about', 'about', 'info']];
    const ALIAS = { appearance: 'personalization', wallpaper: 'personalization', cursor: 'personalization', account: 'accounts', time: 'timelang', language: 'timelang' };
    const pick = t => ALIAS[t] || t;
    let sec = pick(args.tab || 'personalization');
    const P = () => OS.S.prefs, set = (k, v) => { OS.S.prefs[k] = v; OS.save(); OS.apply(); OS.emit('prefs'); };
    const swRow = (b, label, desc, key, after) => {
      const r = el('div', 'oxm'); r.innerHTML = '<p><b>' + esc(label) + '</b>' + (desc ? '<br>' + esc(desc) : '') + '</p><button class="osw' + (P()[key] ? ' on' : '') + '" role="switch" aria-checked="' + !!P()[key] + '" aria-label="' + esc(label) + '"><i></i></button>';
      $('button', r).addEventListener('click', e => { const on = !P()[key]; set(key, on); e.currentTarget.classList.toggle('on', on); e.currentTarget.setAttribute('aria-checked', on); if (after) after(on); });
      b.appendChild(r);
    };
    const rangeRow = (b, label, key, min, max, step) => {
      const r = el('div', 'orange'); r.innerHTML = '<label><b>' + esc(label) + '</b><span>' + P()[key] + 'px</span></label><input type="range" min="' + min + '" max="' + max + '" step="' + step + '" value="' + P()[key] + '" aria-label="' + esc(label) + '">';
      const inp = $('input', r), val = $('span', r);
      inp.addEventListener('input', () => { val.textContent = inp.value + 'px'; set(key, +inp.value); });
      b.appendChild(r);
    };
    const selRow = (b, label, key, opts) => {
      const r = el('div', 'oxm'); r.innerHTML = '<p><b>' + esc(label) + '</b></p><select class="osel" aria-label="' + esc(label) + '">' + opts.map(o => '<option value="' + o[0] + '"' + (String(P()[key]) === String(o[0]) ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>';
      $('select', r).addEventListener('change', e => set(key, +e.target.value)); b.appendChild(r);
    };
    const info = (b, rows) => { const t = el('div', 'oinfo'); t.innerHTML = rows.map(r => '<div><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>').join(''); b.appendChild(t); };
    let netTimer = null;
    function render() {
      clearInterval(netTimer);
      root.innerHTML = '<nav>' + SECS.map(s => '<button class="' + (sec === s[0] ? 'sel' : '') + '" data-s="' + s[0] + '"><i>' + OS.ico[s[2]] + '</i>' + esc(OS.t(s[1])) + '</button>').join('') + '</nav><main></main>';
      const m = $('main', root); const host = { mode: 'settings', rerender: render };
      const sect = (title, fn) => { const d = el('section', 'set-sec'); d.appendChild(el('h3', '', esc(title))); const b = el('div'); d.appendChild(b); fn(b); m.appendChild(d); return d; };
      const SG = window.SproutOS || {};
      if (sec === 'personalization') {
        sect(OS.t('theme'), b => OS.panels.theme(b, host)); sect(OS.t('yoursT'), b => OS.panels.yours(b, host));
        sect(OS.t('wallpaper'), b => OS.panels.wallpaper(b, host)); sect(OS.t('cursor'), b => OS.panels.cursor(b, host));
      } else if (sec === 'accounts') sect(OS.t('account'), b => OS.panels.account(b, host));
      else if (sec === 'display') sect(OS.t('display'), b => {
        rangeRow(b, 'Desktop icon size', 'icons', 40, 84, 2); rangeRow(b, 'Taskbar icon size', 'tbIcons', 24, 44, 2);
        swRow(b, 'Glass and blur', 'Frosted, see-through bars and menus. Turn off for a flatter look and better speed.', 'glass');
        swRow(b, 'Rounded corners', 'Round windows and buttons.', 'round');
      });
      else if (sec === 'sound') sect(OS.t('sound'), b => {
        const on = SG.sound ? !!SG.sound() : true;
        const r = el('div', 'oxm'); r.innerHTML = '<p><b>Game sound</b><br>Beeps and effects inside SproutOS games.</p><button class="osw' + (on ? ' on' : '') + '" role="switch" aria-checked="' + on + '" aria-label="Game sound"><i></i></button>';
        $('button', r).addEventListener('click', e => { const v = SG.sound ? SG.sound(!SG.sound()) : false; e.currentTarget.classList.toggle('on', v); e.currentTarget.setAttribute('aria-checked', v); });
        b.appendChild(r);
      });
      else if (sec === 'network') sect(OS.t('network'), b => {
        const box = el('div'); b.appendChild(box);
        const draw = () => {
          const c = navigator.connection || {};
          box.innerHTML = ''; info(box, [['Status', navigator.onLine ? 'Connected' : 'Offline'], ['Connection type', c.effectiveType ? String(c.effectiveType).toUpperCase() : 'Unknown'], ['Download estimate', c.downlink ? c.downlink + ' Mbps' : 'Unknown'], ['Latency estimate', c.rtt != null ? c.rtt + ' ms' : 'Unknown'], ['Data saver', c.saveData ? 'On' : 'Off']]);
        };
        draw(); netTimer = setInterval(() => { if (!root.isConnected) clearInterval(netTimer); else draw(); }, 2500);
        swRow(b, 'Open websites inside Browser', 'When off, links open straight in a regular browser tab.', 'webInside');
      });
      else if (sec === 'privacy') sect(OS.t('privacy'), b => {
        swRow(b, 'Ad blocker', 'Stops known ad, pop-up and tracking sites from opening, both in the Browser app and when you click links in SproutOS.', 'adblock', () => { OS.toast(OS.S.prefs.adblock ? 'Ad blocker is on' : 'Ad blocker is off'); });
        swRow(b, 'Clear history when shutting down', 'Wipes your game history each time you shut SproutOS down.', 'shieldClear');

        selRow(b, 'Lock automatically after', 'autolock', [[0, 'Never'], [1, '1 minute'], [5, '5 minutes'], [15, '15 minutes'], [30, '30 minutes']]);
        const note = el('p', 'onote'); note.textContent = OS.pwType() === 'none' ? 'Auto-lock needs a password, PIN or pattern. Set one in Accounts.' : 'You will sign in again with your ' + ({ pw: 'password', pin: 'PIN', pat: 'pattern' }[OS.pwType()]) + '.'; b.appendChild(note);
        const r = el('div', 'orow'); r.innerHTML = '<button class="obtn" data-a="hist">Clear game history</button>'; b.appendChild(r);
        r.addEventListener('click', async e => { const a = e.target.closest('[data-a]'); if (!a) return;
          if (a.dataset.a === 'hist') { if (SG.clearHistory) SG.clearHistory(); OS.toast('Game history cleared'); }
 });
      });
      else if (sec === 'apps') sect(OS.t('apps'), b => {
        const ids = OS.allApps ? OS.allApps() : Object.keys(OS.apps).filter(k => !OS.apps[k].alias);
        const pins = OS.S.pins;
        b.appendChild(el('p', 'onote', 'Pick which apps stay pinned to the taskbar.'));
        ids.forEach(id => {
          const r = el('div', 'oapp'); const pinned = pins.includes(id), inst = OS.S.installed.includes(id);
          r.innerHTML = OS.tile(id, 34) + '<b>' + esc(OS.t(id)) + '</b><span class="osp"></span><button class="obtn" data-p="' + id + '">' + (pinned ? 'Unpin' : 'Pin') + '</button>' + (inst ? '<button class="obtn dng" data-r="' + id + '">Remove</button>' : '');
          b.appendChild(r);
        });
        b.addEventListener('click', async e => {
          const p = e.target.closest('[data-p]'), rm = e.target.closest('[data-r]');
          if (p) { const i = OS.S.pins.indexOf(p.dataset.p); if (i < 0) OS.S.pins.push(p.dataset.p); else OS.S.pins.splice(i, 1); OS.save(); OS.emit('apps'); render(); }
          else if (rm && await OS.confirm('Remove ' + OS.t(rm.dataset.r) + '?', 'You can install it again from the Store.', 'Remove', true)) { OS.uninstall(rm.dataset.r); render(); }
        });
        const o = el('div', 'orow'); o.innerHTML = '<button class="obtn pri" data-a="store">' + esc(OS.t('store')) + '</button>'; b.appendChild(o); o.onclick = () => OS.WM.open('store');
      });
      else if (sec === 'timelang') { sect(OS.t('timeT'), b => OS.panels.time(b, host)); sect(OS.t('language'), b => OS.panels.language(b, host)); }
      else if (sec === 'accessibility') sect(OS.t('accessibility'), b => {
        swRow(b, 'High contrast', 'Stronger borders and text.', 'contrast');
        swRow(b, 'Animations', 'Turn off to reduce motion, wallpapers keep still.', 'motion');
        swRow(b, 'Bold text', 'Heavier text across SproutOS.', 'bold');
        b.appendChild(el('p', 'onote', 'Cursor size is under Personalization. Alt+Space opens the start menu.'));
      });
      else if (sec === 'about') sect(OS.t('about'), b => {
        let used = 0; try { used = (localStorage.getItem('sprout.os.fs') || '').length; } catch (e) { }
        const ua = navigator.userAgent, br = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Unknown';
        info(b, [['SproutOS', 'Version 2.1'], ['Signed in as', OS.S.user.name || '-'], ['Browser engine', br], ['Screen', screen.width + ' × ' + screen.height], ['Language', (OS.LANGS.find(l => l[0] === OS.S.lang) || [0, 'English'])[1]], ['Files storage', FS.fmtSize(used)], ['Games', String((SG.catalog || []).length)]]);
        const tb = el('button', 'obtn', 'Take the tour'); tb.style.marginTop = '14px'; tb.onclick = () => OS.tour(true); b.appendChild(tb); const ub = el('button', 'obtn', 'Update log'); ub.style.cssText = 'margin:14px 0 0 8px'; ub.onclick = () => OS.updateLog(); b.appendChild(ub);
      });
      else sect(OS.t('system'), b => {
        let used = 0; try { used = (localStorage.getItem('sprout.os.fs') || '').length; } catch (e) { }
        b.innerHTML = '<p class="omp"><b>SproutOS 2.1</b><br>Files use about ' + FS.fmtSize(used) + ' of browser storage.</p><div class="orow"><button class="obtn" data-a="setup">' + esc(OS.t('runSetup')) + '</button><button class="obtn dng" data-a="reset">' + esc(OS.t('reset')) + '</button></div><p class="onote">' + esc(OS.t('resetD')) + '</p>';
        b.addEventListener('click', async e => {
          const a = e.target.closest('[data-a]'); if (!a) return;
          if (a.dataset.a === 'setup') OS.runSetup && OS.runSetup();
          else if (await OS.confirm(OS.t('reset') + '?', OS.t('resetD'), OS.t('reset'), true)) OS.factoryReset();
        });
      });
    }
    root.addEventListener('click', e => { const s = e.target.closest('[data-s]'); if (s) { sec = s.dataset.s; render(); } });
    OS.on('lang', render);
    render();
    return { onArgs(a) { if (a.tab) { sec = pick(a.tab); render(); } }, destroy() { clearInterval(netTimer); } };
  }
};
OS.factoryReset = () => {
  try { Object.keys(localStorage).filter(k => k.indexOf('sprout.') === 0).forEach(k => localStorage.removeItem(k)); } catch (e) { }
  location.reload();
};
})();
