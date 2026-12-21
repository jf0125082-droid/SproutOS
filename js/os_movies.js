/* ============================================================
   SproutOS — Sprout Movies
   A streaming-style browse app powered by TMDB:
     Home (featured banner + rows), Movies, TV Shows, My List, Search.
   Each title has an in-app trailer player, a "Where to watch" panel
   (the real services that carry it, opened inside the Browser app),
   cast, and similar titles.
   Open Films: creator-released films with explicit Creative Commons
   licenses, played through the creators' official YouTube embeds.
   For current titles, SproutOS does not host or embed unlicensed
   streams: trailers play in-app and full titles are watched on the
   services listed under "Where to watch".
   ============================================================ */
(function () {
'use strict';
const OS = window.OS, { $, $$, esc, el } = OS;
const A = OS.apps;

/* ---------- storage ---------- */
const LSK = 'sprout.os.movies';
const TMDB_KEY = '23de2457b48cbc1224fc54e1dfe90949';
const S0 = Object.assign({ list: [] }, (() => { try { return JSON.parse(localStorage.getItem(LSK)) || {}; } catch (e) { return {}; } })());
if (!Array.isArray(S0.list)) S0.list = [];
const persist = () => { try { localStorage.setItem(LSK, JSON.stringify({ list: S0.list })); } catch (e) { } };
const pkey = (t, id) => (t || 'movie') + '_' + id;

/* ---------- built-in fallback (used only when TMDB cannot be reached) ---------- */
const CIN = [
  ['The Shawshank Redemption', 1994, 'Movie', 'Drama'], ['The Godfather', 1972, 'Movie', 'Crime'], ['The Dark Knight', 2008, 'Movie', 'Action'], ['Pulp Fiction', 1994, 'Movie', 'Crime'], ['Forrest Gump', 1994, 'Movie', 'Drama'], ['Inception', 2010, 'Movie', 'Sci-Fi'], ['The Matrix', 1999, 'Movie', 'Sci-Fi'], ['Fight Club', 1999, 'Movie', 'Drama'], ['Interstellar', 2014, 'Movie', 'Sci-Fi'], ['Parasite', 2019, 'Movie', 'Thriller'],
  ['Spirited Away', 2001, 'Movie', 'Animation'], ['Toy Story', 1995, 'Movie', 'Animation'], ['The Lion King', 1994, 'Movie', 'Animation'], ['Finding Nemo', 2003, 'Movie', 'Animation'], ['Coco', 2017, 'Movie', 'Animation'], ['Spider-Man: Into the Spider-Verse', 2018, 'Movie', 'Animation'], ['Up', 2009, 'Movie', 'Animation'], ['Ratatouille', 2007, 'Movie', 'Animation'], ['Shrek', 2001, 'Movie', 'Animation'], ['The Incredibles', 2004, 'Movie', 'Animation'], ['Moana', 2016, 'Movie', 'Animation'], ['Encanto', 2021, 'Movie', 'Animation'], ['Inside Out', 2015, 'Movie', 'Animation'],
  ['Avengers: Endgame', 2019, 'Movie', 'Action'], ['Jurassic Park', 1993, 'Movie', 'Adventure'], ['Back to the Future', 1985, 'Movie', 'Sci-Fi'], ['Star Wars: A New Hope', 1977, 'Movie', 'Sci-Fi'], ['The Fellowship of the Ring', 2001, 'Movie', 'Fantasy'], ['Harry Potter and the Sorcerer\'s Stone', 2001, 'Movie', 'Fantasy'], ['Gladiator', 2000, 'Movie', 'Action'], ['Titanic', 1997, 'Movie', 'Romance'], ['Mad Max: Fury Road', 2015, 'Movie', 'Action'], ['Whiplash', 2014, 'Movie', 'Drama'], ['La La Land', 2016, 'Movie', 'Musical'],
  ['Get Out', 2017, 'Movie', 'Horror'], ['A Quiet Place', 2018, 'Movie', 'Horror'], ['Superbad', 2007, 'Movie', 'Comedy'], ['The Grand Budapest Hotel', 2014, 'Movie', 'Comedy'], ['Dune', 2021, 'Movie', 'Sci-Fi'], ['Oppenheimer', 2023, 'Movie', 'Drama'], ['Barbie', 2023, 'Movie', 'Comedy'], ['Top Gun: Maverick', 2022, 'Movie', 'Action'], ['Everything Everywhere All at Once', 2022, 'Movie', 'Sci-Fi'], ['Knives Out', 2019, 'Movie', 'Mystery'], ['Joker', 2019, 'Movie', 'Drama'],
  ['Breaking Bad', 2008, 'Show', 'Crime'], ['Game of Thrones', 2011, 'Show', 'Fantasy'], ['Stranger Things', 2016, 'Show', 'Sci-Fi'], ['The Office', 2005, 'Show', 'Comedy'], ['Friends', 1994, 'Show', 'Comedy'], ['Avatar: The Last Airbender', 2005, 'Show', 'Animation'], ['The Mandalorian', 2019, 'Show', 'Sci-Fi'], ['Better Call Saul', 2015, 'Show', 'Crime'], ['The Last of Us', 2023, 'Show', 'Drama'], ['Arcane', 2021, 'Show', 'Animation'], ['Wednesday', 2022, 'Show', 'Mystery'], ['Squid Game', 2021, 'Show', 'Thriller'],
  ['Sherlock', 2010, 'Show', 'Mystery'], ['Black Mirror', 2011, 'Show', 'Sci-Fi'], ['The Bear', 2022, 'Show', 'Drama'], ['Ted Lasso', 2020, 'Show', 'Comedy'], ['Brooklyn Nine-Nine', 2013, 'Show', 'Comedy'], ['Parks and Recreation', 2009, 'Show', 'Comedy'], ['Rick and Morty', 2013, 'Show', 'Animation'], ['Gravity Falls', 2012, 'Show', 'Animation'], ['Bluey', 2018, 'Show', 'Animation'], ['Planet Earth', 2006, 'Show', 'Documentary'], ['The Simpsons', 1989, 'Show', 'Animation'], ['SpongeBob SquarePants', 1999, 'Show', 'Animation'],
  ['Fullmetal Alchemist: Brotherhood', 2009, 'Show', 'Animation'], ['Attack on Titan', 2013, 'Show', 'Animation'], ['Demon Slayer', 2019, 'Show', 'Animation'], ['One Piece', 1999, 'Show', 'Animation']
];
const LOCAL = CIN.map((t, i) => ({ id: 'L' + i, local: true, media_type: t[2] === 'Show' ? 'tv' : 'movie', title: t[0], name: t[0], release_date: t[1] + '-01-01', first_air_date: t[1] + '-01-01', vote_average: 0, genre: t[3], year: t[1] }));

/* ---------- TMDB ---------- */
const BASE = 'https://api.themoviedb.org/3';
const IMG = 'https://image.tmdb.org/t/p/w342', IMGL = 'https://image.tmdb.org/t/p/w500', BACK = 'https://image.tmdb.org/t/p/w1280', LOGO = 'https://image.tmdb.org/t/p/w92', FACE = 'https://image.tmdb.org/t/p/w185';
const cache = new Map(), TTL = 12 * 60 * 1000;
async function tget(path, params, force) {
  const q = new URLSearchParams(Object.assign({ language: 'en-US' }, params || {}));
  q.set('api_key', TMDB_KEY);
  const url = BASE + path + '?' + q.toString();
  const c = cache.get(url); if (!force && c && Date.now() - c.t < TTL) return c.d;
  let last = null;
  for (let a = 0; a < 2; a++) {
    const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 10000);
    try {
      const r = await fetch(url, { signal: ctl.signal, headers: { Accept: 'application/json' } });
      clearTimeout(tm);
      if (r.status === 401) { const e = new Error('TMDB rejected the request.'); e.fatal = true; throw e; }
      if (!r.ok) throw new Error('TMDB error ' + r.status);
      const d = await r.json();
      if (cache.size > 150) cache.delete(cache.keys().next().value);
      cache.set(url, { t: Date.now(), d }); return d;
    } catch (e) { clearTimeout(tm); last = e; if (e.fatal) break; await new Promise(r => setTimeout(r, 350)); }
  }
  throw last || new Error('Network error');
}

/* ---------- helpers ---------- */
const todayISO = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
function released(it, hint) {
  const type = it.media_type || hint || (it.title ? 'movie' : 'tv'), today = todayISO();
  if (type === 'movie') { if (it.status && it.status !== 'Released') return false; const d = it.release_date || ''; return !!d && d.slice(0, 10) <= today; }
  const a = it.first_air_date || ''; return !a || a.slice(0, 10) <= today;
}
const hue = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
const grad = t => { const h = hue(t); return 'linear-gradient(160deg,hsl(' + h % 360 + ' 55% 38%),hsl(' + (h + 50) % 360 + ' 55% 14%))'; };
const titleOf = it => it.title || it.name || 'Untitled';
const yearOf = it => (it.release_date || it.first_air_date || '').slice(0, 4) || '';
const typeOf = it => it.media_type === 'tv' || (!it.media_type && it.name && !it.title) ? 'tv' : 'movie';
const stars = v => Number(v || 0) > 0 ? '★ ' + Number(v).toFixed(1) : '';
const mins = n => n ? (n >= 60 ? Math.floor(n / 60) + 'h ' + (n % 60 ? n % 60 + 'm' : '') : n + 'm').trim() : '';
const slim = it => ({ id: it.id, media_type: typeOf(it), title: titleOf(it), poster_path: it.poster_path || '', backdrop_path: it.backdrop_path || '', vote_average: it.vote_average || 0, release_date: it.release_date || '', first_air_date: it.first_air_date || '', overview: (it.overview || '').slice(0, 400) });

const ROWS = [
  ['trending', 'Trending now', '/trending/all/day', {}, null],
  ['pm', 'Popular movies', '/movie/popular', {}, 'movie'],
  ['top', 'Top rated movies', '/movie/top_rated', {}, 'movie'],
  ['now', 'In theaters', '/movie/now_playing', { region: 'US' }, 'movie'],
  ['ptv', 'Popular TV shows', '/tv/popular', {}, 'tv'],
  ['ttv', 'Top rated TV shows', '/tv/top_rated', {}, 'tv']
];

/* ============================================================ */
A.cinema = {
  name: 'cinema', variant: 'dark', glyph: 'cinema', w: 1040, h: 700, minW: 520, minH: 380, single: true,
  create(win) {
    const root = el('div', 'mv'); win.body.appendChild(root); win.body.classList.add('nopad');
    const st = { tab: 'home', q: '', genre: '', page: 1, pages: 1, items: [], genres: { movie: [], tv: [] }, down: false, seq: 0, hero: [], hi: 0, detail: null };
    let heroTimer = null, deb = null;

    root.innerHTML =
      '<header class="mv-nav">' +
        '<b class="mv-logo">Sprout <span>Movies</span></b>' +
        '<nav class="mv-tabs" role="tablist"><button data-t="home">Home</button><button data-t="movie">Movies</button><button data-t="tv">TV Shows</button><button data-t="free">Open Films</button><button data-t="list">My List <i class="mv-pill">0</i></button></nav>' +
        '<form class="mv-search" role="search"><input class="mv-q" type="search" placeholder="Search titles" aria-label="Search movies and TV shows" autocomplete="off"></form>' +
      '</header>' +
      '<div class="mv-scroll"><div class="mv-page"></div></div>' +
      '<div class="mv-modal" hidden><div class="mv-dlg" role="dialog" aria-modal="true"></div></div>' +
      '<div class="mv-player" hidden></div>';

    const page = $('.mv-page', root), scroller = $('.mv-scroll', root), qIn = $('.mv-q', root), modal = $('.mv-modal', root), dlg = $('.mv-dlg', root), player = $('.mv-player', root);
    const toast = m => OS.toast && OS.toast(m);
    const inList = d => S0.list.findIndex(w => pkey(w.media_type, w.id) === pkey(typeOf(d), d.id));
    const badge = () => { $('.mv-pill', root).textContent = S0.list.length; };

    /* ---------- cards ---------- */
    const reg = new Map();   // id → item, so clicks never depend on array positions
    function card(it, wide) {
      const type = typeOf(it), t = titleOf(it), k = pkey(type, it.id); reg.set(k, it);
      const img = it.poster_path ? '<img alt="" loading="lazy" referrerpolicy="no-referrer" src="' + esc(IMG + it.poster_path) + '">' : '';
      const r = stars(it.vote_average);
      return '<button class="mv-card' + (wide ? ' w' : '') + '" data-k="' + esc(k) + '" aria-label="' + esc(t + (yearOf(it) ? ' (' + yearOf(it) + ')' : '')) + '">' +
        '<span class="mv-poster" style="background:' + grad(t) + '">' + img + '<em>' + esc(t) + '</em>' + (r ? '<i class="mv-rate">' + r + '</i>' : '') + (inList(it) >= 0 ? '<i class="mv-in">✓</i>' : '') + '</span>' +
        '<span class="mv-ct"><b>' + esc(t) + '</b><small>' + esc([yearOf(it), type === 'tv' ? 'TV' : 'Movie'].filter(Boolean).join(' · ')) + '</small></span></button>';
    }
    const grid = items => '<div class="mv-grid">' + items.map(i => card(i)).join('') + '</div>';
    const empty = (h, p) => '<div class="mv-state"><b>' + esc(h) + '</b><span>' + esc(p) + '</span></div>';
    const skel = n => '<div class="mv-grid">' + Array.from({ length: n || 12 }, () => '<div class="mv-sk"></div>').join('') + '</div>';
    page.addEventListener('error', e => { if (e.target.tagName === 'IMG') e.target.remove(); }, true);
    dlg.addEventListener('error', e => { if (e.target.tagName === 'IMG') e.target.remove(); }, true);

    /* ---------- tabs ---------- */
    function drawTabs() { $$('.mv-tabs button', root).forEach(b => b.classList.toggle('sel', b.dataset.t === st.tab && !st.q)); }
    function stopHero() { clearInterval(heroTimer); heroTimer = null; }
    function go(tab) { st.tab = tab; st.q = ''; qIn.value = ''; st.genre = ''; st.page = 1; st.items = []; scroller.scrollTop = 0; drawTabs(); render(); }

    function render() {
      stopHero(); st.seq++; drawTabs();
      if (st.tab === 'free') return renderFree();
      if (st.q) return renderSearch();
      if (st.tab === 'home') return renderHome();
      if (st.tab === 'list') return renderList();
      return renderBrowse();
    }

    /* ---------- offline fallback ---------- */
    function downBanner() { return '<div class="mv-note">Could not reach the movie database from here, so you are seeing a small built-in list. <button data-a="retry">Try again</button></div>'; }
    function renderLocal() {
      let list = LOCAL.slice(); const q = st.q.toLowerCase();
      if (st.tab === 'movie') list = list.filter(t => t.media_type === 'movie'); else if (st.tab === 'tv') list = list.filter(t => t.media_type === 'tv');
      if (q) list = list.filter(t => t.title.toLowerCase().includes(q));
      st.items = list;
      page.innerHTML = downBanner() + '<h2 class="mv-h">' + (q ? 'Search: “' + esc(st.q) + '”' : 'Built-in list') + '</h2>' + (list.length ? grid(list) : empty('Nothing matched', 'Try a different search.'));
    }

    /* ---------- home ---------- */
    async function renderHome() {
      const my = st.seq;
      if (st.down) return renderLocal();
      page.innerHTML = '<div class="mv-hero skeleton"></div>' + ROWS.map(r => '<section class="mv-row"><h2 class="mv-h">' + esc(r[1]) + '</h2><div class="mv-strip">' + Array.from({ length: 8 }, () => '<div class="mv-sk"></div>').join('') + '</div></section>').join('');
      const got = await Promise.all(ROWS.map(r => tget(r[2], r[3]).then(d => (d.results || []).map(i => Object.assign({}, i, { media_type: i.media_type || r[4] })).filter(i => (i.media_type === 'movie' || i.media_type === 'tv') && released(i, i.media_type)), () => null)));
      if (my !== st.seq) return;
      if (got.every(g => g === null)) { st.down = true; return renderLocal(); }
      const hero = (got[0] || []).filter(i => i.backdrop_path && i.overview).slice(0, 6); st.hero = hero; st.hi = 0;
      page.innerHTML = (hero.length ? '<div class="mv-hero"></div>' : '') + got.map((g, n) => g && g.length ? '<section class="mv-row"><h2 class="mv-h">' + esc(ROWS[n][1]) + '</h2><div class="mv-strwrap"><button class="mv-arr l" data-s="-1" aria-label="Scroll left">‹</button><div class="mv-strip">' + g.map(i => card(i)).join('') + '</div><button class="mv-arr r" data-s="1" aria-label="Scroll right">›</button></div></section>' : '').join('');
      if (hero.length) { drawHero(); heroTimer = setInterval(() => { if (!root.isConnected) return stopHero(); if (modal.hidden && player.hidden) { st.hi = (st.hi + 1) % st.hero.length; drawHero(); } }, 9000); }
    }
    function drawHero() {
      const h = $('.mv-hero', root); if (!h || !st.hero.length) return;
      const it = st.hero[st.hi], type = typeOf(it); reg.set(pkey(type, it.id), it);
      h.style.backgroundImage = 'linear-gradient(90deg,rgba(10,7,5,.92) 0%,rgba(10,7,5,.55) 45%,rgba(10,7,5,.1) 100%),linear-gradient(0deg,#0d0a08 0%,transparent 35%),url("' + BACK + it.backdrop_path + '")';
      h.innerHTML = '<div class="mv-hc"><span class="mv-tag">' + (type === 'tv' ? 'TV series' : 'Movie') + ' · trending</span><h1>' + esc(titleOf(it)) + '</h1><p class="mv-meta">' + esc([stars(it.vote_average), yearOf(it)].filter(Boolean).join(' · ')) + '</p><p class="mv-ov">' + esc(it.overview) + '</p><div class="mv-btns"><button class="mv-b pri" data-a="herotrailer">▶ Play trailer</button><button class="mv-b" data-a="heroinfo">More info</button></div></div>' +
        '<div class="mv-dots">' + st.hero.map((_, i) => '<button data-h="' + i + '" class="' + (i === st.hi ? 'sel' : '') + '" aria-label="Featured ' + (i + 1) + '"></button>').join('') + '</div>';
    }

    /* ---------- movies / tv ---------- */
    async function loadGenres() { try { const [m, t] = await Promise.all([tget('/genre/movie/list'), tget('/genre/tv/list')]); st.genres = { movie: m.genres || [], tv: t.genres || [] }; if (st.tab === 'movie' || st.tab === 'tv') drawChips(); } catch (e) { } }
    function drawChips() {
      const box = $('.mv-chips', root); if (!box) return;
      const list = st.genres[st.tab] || [];
      box.innerHTML = '<button data-g="" class="' + (!st.genre ? 'sel' : '') + '">All</button>' + list.map(g => '<button data-g="' + g.id + '" class="' + (String(st.genre) === String(g.id) ? 'sel' : '') + '">' + esc(g.name) + '</button>').join('');
    }
    async function renderBrowse(more) {
      const my = st.seq, type = st.tab;
      if (st.down) return renderLocal();
      if (!more) { page.innerHTML = '<h2 class="mv-h">' + (type === 'movie' ? 'Movies' : 'TV shows') + '</h2><div class="mv-chips"></div><div class="mv-res">' + skel(14) + '</div><div class="mv-more"></div>'; drawChips(); }
      try {
        const p = { page: st.page, sort_by: 'popularity.desc', include_adult: false };
        if (st.genre) p.with_genres = st.genre;
        if (type === 'movie') { p['primary_release_date.lte'] = todayISO(); p['vote_count.gte'] = 30; } else { p['first_air_date.lte'] = todayISO(); p['vote_count.gte'] = 30; }
        const d = await tget('/discover/' + type, p); if (my !== st.seq) return;
        const list = (d.results || []).map(i => Object.assign({}, i, { media_type: type })).filter(i => released(i, type));
        st.pages = Math.min(d.total_pages || 1, 500);
        st.items = more ? st.items.concat(list) : list;
        $('.mv-res', root).innerHTML = st.items.length ? grid(st.items) : empty('Nothing here', 'Try another genre.');
        $('.mv-more', root).innerHTML = st.page < st.pages ? '<button class="mv-b" data-a="more">Show more</button>' : '';
      } catch (e) { if (my !== st.seq) return; st.down = true; renderLocal(); }
    }

    /* ---------- search ---------- */
    async function renderSearch() {
      const my = st.seq;
      const openHits = OPEN_FILMS.filter(f => (f.title + ' ' + f.genre + ' ' + f.year).toLowerCase().includes(st.q.toLowerCase()));
      page.innerHTML = '<h2 class="mv-h">Results for “' + esc(st.q) + '”</h2><div class="mv-res">' + skel(10) + '</div>';
      const showResults = list => {
        if (my !== st.seq) return;
        st.items = list;
        const parts = [];
        if (list.length) parts.push('<h3 class="mv-h">Movies and TV</h3>' + grid(list));
        if (openHits.length) parts.push('<h3 class="mv-h">Open Films · watch in SproutOS</h3><div class="mv-grid">' + openHits.map(fcard).join('') + '</div>');
        $('.mv-res', root).innerHTML = parts.length ? parts.join('') : empty('No matches', 'Check the spelling or try a shorter search.');
      };
      try {
        const d = await tget('/search/multi', { query: st.q, include_adult: false }); if (my !== st.seq) return;
        const list = (d.results || []).filter(i => (i.media_type === 'movie' || i.media_type === 'tv') && released(i, i.media_type));
        showResults(list);
      } catch (e) {
        const list = LOCAL.filter(i => i.title.toLowerCase().includes(st.q.toLowerCase()));
        showResults(list);
      }
    }

    /* ---------- creator-released open films ---------- */
    const OPEN_FILMS = [
      { id: 'RzTg7YXuy34', title: 'Sita Sings the Blues', year: 2008, genre: 'Animation · Musical · Drama', duration: '82 min', feature: true, license: 'CC BY-SA 3.0', source: 'https://www.sitasingstheblues.com/watch.html', credit: 'Nina Paley | sitasingstheblues.com' },
      { id: 'YE7VzlLtp-4', title: 'Big Buck Bunny', year: 2008, genre: 'Animation · Comedy', duration: '10 min', license: 'CC BY 3.0', source: 'https://peach.blender.org/about/', credit: '© Blender Foundation | bigbuckbunny.org' },
      { id: 'eRsGyueVLvQ', title: 'Sintel', year: 2010, genre: 'Animation · Fantasy', duration: '15 min', license: 'CC BY 3.0', source: 'https://durian.blender.org/about/', credit: '© copyright Blender Foundation | sintel.org' },
      { id: 'OHOpb2fS-cM', title: 'Tears of Steel', year: 2012, genre: 'Sci-Fi · Action', duration: '12 min', license: 'CC BY 3.0', source: 'https://mango.blender.org/about/', credit: '© Blender Foundation | mango.blender.org' },
      { id: 'WhWc3b3KhnY', title: 'Spring', year: 2019, genre: 'Animation · Fantasy', duration: '8 min', license: 'CC BY 4.0', source: 'https://studio.blender.org/projects/spring/pages/about/', credit: '© Blender Foundation | cloud.blender.org/spring' }
    ];
    const OPEN_FILM_BY_ID = new Map(OPEN_FILMS.map(f => [f.id, f]));
    const fcard = it => '<article class="mv-card"><span class="mv-poster" style="background:' + grad(it.title) + '"><img alt="" loading="lazy" referrerpolicy="no-referrer" src="https://i.ytimg.com/vi/' + esc(it.id) + '/hqdefault.jpg"><em>' + esc(it.title) + '</em><i class="mv-rate free">' + (it.feature ? 'Feature' : 'Open') + '</i></span><span class="mv-ct"><b>' + esc(it.title) + '</b><small>' + esc(it.year + ' · ' + it.duration) + '</small></span><button type="button" class="mv-b pri sm" data-f="' + esc(it.id) + '">▶ ' + (it.feature ? 'Watch full movie' : 'Watch full film') + '</button></article>';
    function renderFree() {
      const q = st.q.toLowerCase();
      const films = OPEN_FILMS.filter(f => !q || (f.title + ' ' + f.genre + ' ' + f.year).toLowerCase().includes(q));
      page.innerHTML = '<h2 class="mv-h">Open Films</h2><p class="mv-sub">Films released by Blender Foundation under Creative Commons licenses. Select a title to play its official YouTube embed. Each film lists its license and creator credit.</p><div class="mv-res">' + (films.length ? '<div class="mv-grid">' + films.map(fcard).join('') + '</div>' : empty('No open films matched', 'Try searching for Big Buck Bunny, Sintel, Tears of Steel, or Spring.')) + '</div>';
    }
    function playFree(id) {
      const it = OPEN_FILM_BY_ID.get(id); if (!it) return;
      player.hidden = false; player.dataset.key = it.id; player.dataset.url = 'https://www.youtube.com/watch?v=' + it.id;
      player.innerHTML = '<div class="mv-pbox"><div class="mv-pbar"><b>' + esc(it.title) + '</b><span><button class="mv-b sm" data-p="ext">Open in Browser</button><button class="mv-b sm" data-p="close">Close</button></span></div>' +
        '<div class="mv-pwrap"><iframe title="' + esc(it.title) + ' — official Blender film" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(it.id) + '?autoplay=1&mute=1&playsinline=1&rel=0&modestbranding=1"></iframe><div class="mv-pfall"><p>If the official YouTube embed is blocked, open the creator’s upload in the Browser app.</p><button class="mv-b pri" data-p="ext">Watch on YouTube</button></div></div></div>' +
        '<p class="mv-dim mv-fdesc">' + esc(it.genre + ' · ' + it.year + ' · ' + it.license) + '<br>Credit: ' + esc(it.credit) + ' · <a href="' + esc(it.source) + '" target="_blank" rel="noopener noreferrer">License and film details</a></p>';
    }

    /* ---------- my list ---------- */
    function renderList() {
      st.items = S0.list.slice();
      page.innerHTML = '<h2 class="mv-h">My list</h2>' + (st.items.length ? grid(st.items) : empty('Your list is empty', 'Open any title and choose “Add to my list”.'));
    }

    /* ---------- detail ---------- */
    function closeDetail() { modal.hidden = true; st.detail = null; dlg.innerHTML = ''; }
    function btnState() {
      const d = st.detail; if (!d) return;
      const b = $('[data-d=list]', dlg); if (b) { const on = inList(d) >= 0; b.textContent = on ? '✓ In my list' : '+ Add to my list'; b.classList.toggle('on', on); }
    }
    async function openDetail(item) {
      const type = typeOf(item); modal.hidden = false; modal.scrollTop = 0;
      const base = slim(item); base.media_type = type; st.detail = base;
      dlg.innerHTML = '<div class="mv-dhero"><button class="mv-x" data-d="close" aria-label="Close">✕</button><div class="mv-dhc"><span class="mv-tag">' + (type === 'tv' ? 'TV series' : 'Movie') + '</span><h2></h2><p class="mv-tagline"></p><div class="mv-badges"></div></div></div>' +
        '<div class="mv-dbody"><div class="mv-btns"><button class="mv-b pri" data-d="trailer" disabled>▶ Trailer</button><button class="mv-b" data-d="watch">Where to watch</button><button class="mv-b" data-d="list">+ Add to my list</button></div>' +
        '<p class="mv-ov2"></p><div class="mv-watch" hidden></div><section class="mv-sec" hidden data-sec="cast"><h3>Cast</h3><div class="mv-cast"></div></section><section class="mv-sec" hidden data-sec="sim"><h3>More like this</h3><div class="mv-strip sm"></div></section></div>';
      $('h2', dlg).textContent = base.title;
      $('.mv-badges', dlg).innerHTML = [stars(base.vote_average), yearOf(base)].filter(Boolean).map(c => '<span>' + esc(c) + '</span>').join('');
      $('.mv-ov2', dlg).textContent = base.overview || '';
      if (base.backdrop_path) $('.mv-dhero', dlg).style.backgroundImage = 'linear-gradient(180deg,rgba(13,10,8,.25),#16100c),url("' + BACK + base.backdrop_path + '")';
      btnState();
      if (item.local || st.down) { $('.mv-ov2', dlg).textContent = 'This title is from the built-in list, so there is no synopsis or trailer. Try again when the movie database is reachable.'; $('[data-d=watch]', dlg).hidden = true; return; }
      try {
        const d = await tget('/' + type + '/' + item.id, { append_to_response: 'credits,videos,similar,watch/providers' });
        if (!st.detail || st.detail.id !== base.id || st.detail.media_type !== type) return;
        if (type === 'movie' && !released(d, 'movie')) { toast('This movie has not been released yet.'); closeDetail(); return; }
        const vids = ((d.videos || {}).results || []).filter(v => v.site === 'YouTube');
        const tr = vids.find(v => v.type === 'Trailer' && v.official) || vids.find(v => v.type === 'Trailer') || vids.find(v => v.type === 'Teaser') || vids[0];
        const wp = ((d['watch/providers'] || {}).results || {}).US || null;
        st.detail = Object.assign({}, base, { title: d.title || d.name || base.title, poster_path: d.poster_path || base.poster_path, backdrop_path: d.backdrop_path || base.backdrop_path, vote_average: d.vote_average || 0, release_date: d.release_date || '', first_air_date: d.first_air_date || '', overview: d.overview || base.overview, trailer: tr ? tr.key : '', providers: wp });
        $('h2', dlg).textContent = st.detail.title; $('.mv-tagline', dlg).textContent = d.tagline ? '“' + d.tagline + '”' : '';
        const run = type === 'movie' ? mins(d.runtime) : (d.number_of_seasons ? d.number_of_seasons + ' season' + (d.number_of_seasons > 1 ? 's' : '') : '');
        $('.mv-badges', dlg).innerHTML = [stars(d.vote_average), yearOf(st.detail), run, (d.genres || []).slice(0, 3).map(g => g.name).join(', ')].filter(Boolean).map(c => '<span>' + esc(c) + '</span>').join('');
        $('.mv-ov2', dlg).textContent = d.overview || 'No synopsis available.';
        if (d.backdrop_path) $('.mv-dhero', dlg).style.backgroundImage = 'linear-gradient(180deg,rgba(13,10,8,.25),#16100c),url("' + BACK + d.backdrop_path + '")';
        const tb = $('[data-d=trailer]', dlg); if (tb) { tb.disabled = !tr; if (!tr) tb.textContent = 'No trailer'; }
        const cast = ((d.credits || {}).cast || []).slice(0, 14);
        if (cast.length) { $('[data-sec=cast]', dlg).hidden = false; $('.mv-cast', dlg).innerHTML = cast.map(p => '<div class="mv-person"><span class="mv-av" style="background:' + grad(p.name || '') + '">' + (p.profile_path ? '<img alt="" loading="lazy" referrerpolicy="no-referrer" src="' + esc(FACE + p.profile_path) + '">' : '') + '</span><b>' + esc(p.name || '') + '</b><small>' + esc(p.character || '') + '</small></div>').join(''); }
        const sim = ((d.similar || {}).results || []).filter(s => released(s, type)).slice(0, 12).map(s => Object.assign({}, s, { media_type: type }));
        if (sim.length) { $('[data-sec=sim]', dlg).hidden = false; $('.mv-strip', dlg).innerHTML = sim.map(s => card(s)).join(''); }
        btnState();
      } catch (e) { $('.mv-ov2', dlg).textContent = (base.overview ? base.overview + ' ' : '') + '(Could not load more details.)'; }
    }
    function watchUrl(d) { return 'https://www.themoviedb.org/' + d.media_type + '/' + d.id + '/watch'; }
    function openInBrowser(url) { try { OS.WM.open('browser', { url }); } catch (e) { window.open(url, '_blank', 'noopener,noreferrer'); } }
    function toggleWatch() {
      const d = st.detail, box = $('.mv-watch', dlg); if (!d || !box) return;
      if (!box.hidden) { box.hidden = true; return; }
      const wp = d.providers || {}, groups = [['flatrate', 'Stream'], ['free', 'Free'], ['ads', 'Free with ads'], ['rent', 'Rent'], ['buy', 'Buy']].filter(g => (wp[g[0]] || []).length);
      box.innerHTML = '<h3>Where to watch</h3>' + (groups.length ? groups.map(g => '<div class="mv-pg"><span>' + g[1] + '</span><div>' + wp[g[0]].slice(0, 10).map(p => '<button class="mv-prov" data-d="open" title="' + esc(p.provider_name) + '">' + (p.logo_path ? '<img alt="" referrerpolicy="no-referrer" src="' + esc(LOGO + p.logo_path) + '">' : '') + '<small>' + esc(p.provider_name) + '</small></button>').join('') + '</div></div>').join('') : '<p class="mv-dim">No US streaming services are listed for this title right now.</p>') +
        '<div class="mv-btns"><button class="mv-b pri" data-d="open">Open watch page in Browser</button></div><p class="mv-dim">SproutOS does not host movies. Tap a service to open its page in the Browser app, then play it there with your own account.</p>';
      box.hidden = false; box.scrollIntoView({ block: 'nearest', behavior: OS.S.prefs.motion === false ? 'auto' : 'smooth' });
    }

    /* ---------- trailer player ---------- */
    function playTrailer(key, title, d) {
      player.hidden = false; player.dataset.url = '';
      player.innerHTML = '<div class="mv-pbox"><div class="mv-pbar"><b>' + esc(title) + ' — trailer</b><span><button class="mv-b sm" data-p="ext">Open on YouTube in Browser</button><button class="mv-b sm" data-p="close">Close</button></span></div>' +
        '<div class="mv-pwrap"><iframe title="' + esc(title) + ' trailer" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(key) + '?autoplay=1&rel=0&modestbranding=1"></iframe><div class="mv-pfall"><p>If the video stays blank, this page is not letting SproutOS show YouTube inside it.</p><button class="mv-b pri" data-p="ext">Watch it in the Browser app</button></div></div></div>';
      player.dataset.key = key;
    }
    const closePlayer = () => { player.hidden = true; player.innerHTML = ''; };

    /* ---------- events ---------- */
    root.addEventListener('click', e => {
      const t = e.target;
      const tab = t.closest('[data-t]'); if (tab) { go(tab.dataset.t); return; }
      const arr = t.closest('[data-s]'); if (arr) { const s = arr.parentElement.querySelector('.mv-strip'); s.scrollBy({ left: +arr.dataset.s * s.clientWidth * .85, behavior: 'smooth' }); return; }
      const dot = t.closest('[data-h]'); if (dot) { st.hi = +dot.dataset.h; drawHero(); return; }
      const fc = t.closest('[data-f]'); if (fc) { playFree(fc.dataset.f); return; }
      const gen = t.closest('[data-g]'); if (gen) { st.genre = gen.dataset.g; st.page = 1; st.seq++; renderBrowse(); return; }
      const p = t.closest('[data-p]');
      if (p) { if (p.dataset.p === 'close') closePlayer(); else { const k = player.dataset.key, u = player.dataset.url; closePlayer(); openInBrowser(k ? 'https://www.youtube.com/watch?v=' + k : u); } return; }
      const a = t.closest('[data-a]');
      if (a) {
        const k = a.dataset.a;
        if (k === 'retry') { st.down = false; cache.clear(); render(); loadGenres(); }
        else if (k === 'more') { st.page++; renderBrowse(true); }
        else if (k === 'heroinfo') { const it = st.hero[st.hi]; if (it) openDetail(it); }
        else if (k === 'herotrailer') { const it = st.hero[st.hi]; if (it) heroTrailer(it); }
        return;
      }
      const d = t.closest('[data-d]');
      if (d && st.detail) {
        const k = d.dataset.d, cur = st.detail;
        if (k === 'close') closeDetail();
        else if (k === 'trailer' && cur.trailer) playTrailer(cur.trailer, cur.title, cur);
        else if (k === 'watch') toggleWatch();
        else if (k === 'open') openInBrowser(watchUrl(cur));
        else if (k === 'list') {
          const i = inList(cur);
          if (i >= 0) { S0.list.splice(i, 1); toast('Removed from my list'); } else { S0.list.unshift(slim(cur)); toast('Added to my list'); }
          persist(); badge(); btnState(); if (st.tab === 'list' && !st.q) renderList();
        }
        return;
      }
      if (d && !st.detail) return;
      const c = t.closest('.mv-card'); if (c) { const it = reg.get(c.dataset.k); if (it) { if (!modal.hidden) { dlg.scrollTop = 0; modal.scrollTop = 0; } openDetail(it); } }
    });
    async function heroTrailer(it) {
      const type = typeOf(it);
      try {
        const d = await tget('/' + type + '/' + it.id + '/videos');
        const v = (d.results || []).filter(x => x.site === 'YouTube'), tr = v.find(x => x.type === 'Trailer') || v[0];
        if (tr) playTrailer(tr.key, titleOf(it), it); else { toast('No trailer found. Opening details.'); openDetail(it); }
      } catch (e) { openDetail(it); }
    }
    modal.addEventListener('click', e => { if (e.target === modal) closeDetail(); });
    player.addEventListener('click', e => { if (e.target === player) closePlayer(); });
    qIn.addEventListener('input', () => { clearTimeout(deb); deb = setTimeout(() => { st.q = qIn.value.trim(); st.page = 1; scroller.scrollTop = 0; render(); }, 380); });
    $('.mv-search', root).addEventListener('submit', e => { e.preventDefault(); clearTimeout(deb); st.q = qIn.value.trim(); st.page = 1; render(); });
    root.addEventListener('keydown', e => {
      const typing = /^(input|select|textarea)$/i.test(e.target.tagName || '');
      if (typing) e.stopPropagation();
      if (e.key === 'Escape') { if (!player.hidden) { e.preventDefault(); e.stopPropagation(); closePlayer(); } else if (!modal.hidden) { e.preventDefault(); e.stopPropagation(); closeDetail(); } return; }
      if (typing) return;
      if (e.key === '/') { e.preventDefault(); qIn.focus(); qIn.select(); }
    });

    badge(); drawTabs(); render(); loadGenres();
    return { destroy() { stopHero(); st.seq++; clearTimeout(deb); } };
  }
};
})();
