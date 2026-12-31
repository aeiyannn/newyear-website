/* Wish Lantern Sky 2027 — static site + shared wishes API
 * Usage: node server.js   (PORT env var optional, default 8137)
 */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const DATA_FILE = path.join(ROOT, 'data', 'wishes.json');
const PORT = Number(process.env.PORT) || 8137;
const MAX_WISHES = 500;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8'
};

const CATEGORIES = ['Peace', 'Family', 'Health', 'Career'];
const COLORS = ['amber', 'gold', 'ember', 'starlight'];
const SHAPES = ['classic', 'round', 'lotus'];

function readWishes() {
  try {
    const list = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    return Array.isArray(list) ? list : [];
  } catch (e) {
    return [];
  }
}

function writeWishes(list) {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(list, null, 2));
}

function sanitizeWish(body) {
  if (!body || typeof body !== 'object') return null;
  const wishText = String(body.wish || '').trim().slice(0, 300);
  if (!wishText) return null;
  return {
    id: /^[a-zA-Z0-9_-]{1,64}$/.test(String(body.id || '')) ? String(body.id) :
      'user-' + Date.now() + '-' + Math.floor(Math.random() * 10000),
    wish: wishText,
    author: String(body.author || 'Anonymous').trim().slice(0, 40) || 'Anonymous',
    category: CATEGORIES.indexOf(body.category) !== -1 ? body.category : 'Peace',
    color: COLORS.indexOf(body.color) !== -1 ? body.color : 'amber',
    shape: SHAPES.indexOf(body.shape) !== -1 ? body.shape : 'classic',
    loves: 0,
    createdAt: new Date().toISOString()
  };
}

function sendJson(res, status, obj) {
  const data = JSON.stringify(obj);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(data);
}

function readBody(req) {
  return new Promise(function (resolve, reject) {
    let size = 0;
    const chunks = [];
    req.on('data', function (chunk) {
      size += chunk.length;
      if (size > 16384) { reject(new Error('too large')); req.destroy(); return; }
      chunks.push(chunk);
    });
    req.on('end', function () {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); }
      catch (e) { reject(e); }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(function (req, res) {
  const url = new URL(req.url, 'http://localhost');
  const pathname = decodeURIComponent(url.pathname);

  if (pathname === '/api/wishes') {
    if (req.method === 'GET') {
      sendJson(res, 200, readWishes());
      return;
    }
    if (req.method === 'POST') {
      readBody(req).then(function (body) {
        const wish = sanitizeWish(body);
        if (!wish) { sendJson(res, 400, { error: 'invalid wish' }); return; }
        const list = readWishes();
        if (list.some(function (w) { return w.id === wish.id; })) {
          sendJson(res, 200, wish);
          return;
        }
        list.unshift(wish);
        writeWishes(list.slice(0, MAX_WISHES));
        sendJson(res, 201, wish);
      }).catch(function () {
        sendJson(res, 400, { error: 'bad request' });
      });
      return;
    }
    res.writeHead(405, { 'Allow': 'GET, POST' });
    res.end();
    return;
  }

  // Static files
  let filePath = path.normalize(path.join(ROOT, pathname === '/' ? 'index.html' : pathname));
  if (filePath !== ROOT && filePath.indexOf(ROOT + path.sep) !== 0) {
    res.writeHead(403); res.end('Forbidden'); return;
  }
  fs.readFile(filePath, function (err, data) {
    if (err) {
      // SPA-style fallback: unknown extensionless paths -> 404
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream' });
    res.end(data);
  });
});

server.listen(PORT, function () {
  console.log('Wish Lantern Sky running at http://localhost:' + PORT);
});
