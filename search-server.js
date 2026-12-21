'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = __dirname;
const HOST = process.env.HOST || '0.0.0.0';
const PORT = Number(process.env.PORT || 8080);
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.webp': 'image/webp', '.woff2': 'font/woff2'
};
const cache = new Map();
const usage = new Map();
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 30;

function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(JSON.stringify(body));
}
function clientAddress(req) {
  const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return forwarded || req.socket.remoteAddress || 'unknown';
}
function allowedSearch(address) {
  const now = Date.now();
  let item = usage.get(address);
  if (!item || now - item.start >= WINDOW_MS) item = { start: now, count: 0 };
  item.count++;
  usage.set(address, item);
  if (usage.size > 5000) for (const [ip, entry] of usage) if (now - entry.start >= WINDOW_MS) usage.delete(ip);
  return item.count <= MAX_PER_WINDOW;
}
async function braveSearch(q) {
  const key = process.env.BRAVE_SEARCH_API_KEY;
  if (!key) throw Object.assign(new Error('Search is not configured yet.'), { status: 503 });
  const endpoint = new URL('https://api.search.brave.com/res/v1/web/search');
  endpoint.searchParams.set('q', q);
  endpoint.searchParams.set('count', '10');
  const response = await fetch(endpoint, {
    headers: { Accept: 'application/json', 'X-Subscription-Token': key },
    signal: AbortSignal.timeout(15000)
  });
  if (!response.ok) throw Object.assign(new Error(`Brave Search returned HTTP ${response.status}.`), { status: 502 });
  const data = await response.json();
  const results = (((data || {}).web || {}).results || []).slice(0, 10).flatMap(item => {
    try {
      const target = new URL(item.url);
      if (!['http:', 'https:'].includes(target.protocol)) return [];
      return [{ title: String(item.title || '').slice(0, 300), url: target.href, site: target.hostname, description: String(item.description || '').replace(/<[^>]*>/g, '').slice(0, 1200) }];
    } catch { return []; }
  });
  return { results };
}
async function handleSearch(req, res, url) {
  if (req.method !== 'GET') return json(res, 405, { error: 'Only GET requests are supported.' });
  const q = (url.searchParams.get('q') || '').trim();
  if (!q || q.length > 240) return json(res, 400, { error: 'Enter a search up to 240 characters.' });
  const address = clientAddress(req);
  const cacheKey = q.toLowerCase();
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.at < 60_000) return json(res, 200, cached.data);
  if (!allowedSearch(address)) return json(res, 429, { error: 'Too many searches at once. Please wait a minute and try again.' });
  try {
    const data = await braveSearch(q);
    cache.set(cacheKey, { at: Date.now(), data });
    if (cache.size > 300) cache.delete(cache.keys().next().value);
    return json(res, 200, data);
  } catch (err) {
    const status = err.status || (err.name === 'TimeoutError' ? 504 : 502);
    const message = err.status === 503 ? err.message : err.status === 502 ? err.message : err.name === 'TimeoutError' ? 'Brave Search took too long to respond.' : 'Could not reach Brave Search. Check the service configuration and connection.';
    return json(res, status, { error: message });
  }
}
async function handleStatic(req, res, pathname) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { error: 'Only GET requests are supported.' });
  let decoded;
  try { decoded = decodeURIComponent(pathname); } catch { return json(res, 400, { error: 'Invalid path.' }); }
  const relative = decoded === '/' ? 'index.html' : decoded.replace(/^\/+/, '');
  let target = path.resolve(ROOT, relative);
  if (target !== ROOT && !target.startsWith(ROOT + path.sep)) return json(res, 403, { error: 'Forbidden.' });
  try {
    const stat = await fs.promises.stat(target);
    if (stat.isDirectory()) target = path.join(target, 'index.html');
    const content = await fs.promises.readFile(target);
    const type = MIME[path.extname(target).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': target.endsWith('index.html') ? 'no-cache' : 'public, max-age=300', 'X-Content-Type-Options': 'nosniff' });
    if (req.method === 'HEAD') return res.end();
    return res.end(content);
  } catch { return json(res, 404, { error: 'Not found.' }); }
}

const server = http.createServer(async (req, res) => {
  let url;
  try { url = new URL(req.url, `http://${req.headers.host || 'localhost'}`); }
  catch { return json(res, 400, { error: 'Invalid request URL.' }); }
  if (url.pathname === '/api/search') return handleSearch(req, res, url);
  return handleStatic(req, res, url.pathname);
});
server.listen(PORT, HOST, () => console.log(`SproutOS listening on ${HOST}:${PORT}`));
server.on('error', err => { console.error(`SproutOS could not start: ${err.message}`); process.exitCode = 1; });
