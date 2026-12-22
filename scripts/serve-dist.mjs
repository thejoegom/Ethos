#!/usr/bin/env node
/**
 * Servidor local de QA para `dist/` de Ethos Clinical.
 *
 * - Node puro (http), solo GET/HEAD, bind 127.0.0.1.
 * - Aplica las cabeceras de `dist/_headers` con la misma semántica que Cloudflare Pages:
 *   todas las reglas que coinciden se aplican en orden; si una cabecera se repite, sus
 *   valores se UNEN con `, ` (no "gana la última"); `! Cabecera` (detach) elimina lo
 *   acumulado por reglas anteriores antes de seguir. Las reglas con patrón de host
 *   (p. ej. `https://:project.pages.dev/*`) no aplican a 127.0.0.1 y se ignoran en local.
 * - Soporta Range (206) — necesario para el <video> sin faststart.
 * - MIME para html, css, js, mjs, json, woff2, avif, webp, png, jpg, jpeg, svg, ico, mp4, xml, txt.
 * - `_headers` y `_redirects` no se sirven como contenido. Cualquier ruta inexistente (incluida
 *   `/mail.php` y variantes de mayúsculas: en Cloudflare Pages el archivo no existe) responde
 *   **404** con `dist/404.html` (si existe) como `text/html; charset=utf-8` y las cabeceras de
 *   `_headers` que apliquen a la ruta pedida (p. ej. `/*`), igual que Cloudflare Pages.
 *
 * Uso: node scripts/serve-dist.mjs [--port 4180] [--host 127.0.0.1] [--root dist]
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

function parseArgs(argv) {
  const out = {
    port: 4180,
    host: '127.0.0.1',
    root: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist'),
  };
  for (let i = 2; i < argv.length; i++) {
    const arg = argv[i];
    const eq = arg.indexOf('=');
    const key = eq > -1 ? arg.slice(0, eq) : arg;
    let val = eq > -1 ? arg.slice(eq + 1) : undefined;
    if (val === undefined && i + 1 < argv.length && !argv[i + 1].startsWith('--')) val = argv[++i];
    if (key === '--port' || key === '-p') out.port = Number(val);
    else if (key === '--host') out.host = val;
    else if (key === '--root') out.root = path.resolve(val);
    else if (key === '--help' || key === '-h') {
      console.log('node scripts/serve-dist.mjs [--port 4180] [--host 127.0.0.1] [--root dist]');
      process.exit(0);
    }
  }
  if (!Number.isInteger(out.port) || out.port < 0 || out.port > 65535) {
    console.error('Puerto inválido');
    process.exit(2);
  }
  return out;
}

const args = parseArgs(process.argv);
const ROOT = args.root;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.avif': 'image/avif',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

/* ----------------------------- _headers parser ---------------------------- */

/** @returns {{ pattern: string, headers: [string, string][] }[]} */
function parseHeadersFile(text) {
  const rules = [];
  let current = null;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const indented = /^[ \t]/.test(rawLine);
    if (!indented) {
      // Nueva regla (patrón de URL)
      current = { pattern: line, headers: [] };
      rules.push(current);
      continue;
    }
    if (!current) continue;
    // Detach: `! NombreCabecera` (sin valor). Se guarda tal cual; resolveHeaders lo interpreta.
    if (line.startsWith('!')) {
      current.headers.push([line, '']);
      continue;
    }
    const idx = line.indexOf(':');
    if (idx > 0) current.headers.push([line.slice(0, idx).trim(), line.slice(idx + 1).trim()]);
  }
  return rules;
}

function matchPattern(pattern, urlPath) {
  if (pattern === '/*') return urlPath.startsWith('/');
  if (pattern.endsWith('/*')) {
    const base = pattern.slice(0, -1); // conserva la barra: '/_astro/*' -> '/_astro/'
    return urlPath.startsWith(base);
  }
  if (pattern.includes('*')) {
    const re = new RegExp('^' + pattern.split('*').map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$');
    return re.test(urlPath);
  }
  return urlPath === pattern;
}

/**
 * Aplica las reglas coincidentes en orden con la semántica real de Cloudflare Pages:
 *  - cabecera repetida → valores unidos con `, ` (en orden);
 *  - `! Nombre` → elimina lo acumulado para esa cabecera (detach);
 *  - reglas con patrón de host (`https://...`) → se ignoran en local (no aplican a 127.0.0.1).
 */
function resolveHeaders(rules, urlPath) {
  /** @type {Map<string, [string, string]>} */
  const merged = new Map();
  for (const rule of rules) {
    if (/^[a-z][a-z0-9+.-]*:\/\//i.test(rule.pattern)) continue; // patrón de host: solo Cloudflare
    if (!matchPattern(rule.pattern, urlPath)) continue;
    for (const [name, value] of rule.headers) {
      const key = name.toLowerCase();
      if (key.startsWith('!')) { merged.delete(key.slice(1).trim()); continue; }
      const prev = merged.get(key);
      merged.set(key, prev ? [prev[0], `${prev[1]}, ${value}`] : [name, value]);
    }
  }
  return Object.fromEntries([...merged.values()]);
}

const headersFile = path.join(ROOT, '_headers');
const headerRules = fs.existsSync(headersFile) ? parseHeadersFile(fs.readFileSync(headersFile, 'utf8')) : [];

/* --------------------------------- Server --------------------------------- */

function sendText(res, status, text, method, extraHeaders = {}) {
  const body = Buffer.from(text, 'utf8');
  res.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Content-Length': body.length,
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  if (method === 'HEAD') res.end();
  else res.end(body);
}

/** Sirve `dist/404.html` con status 404 (como Cloudflare Pages) aplicando las cabeceras de `_headers` para la ruta pedida. */
function sendNotFound(res, method, urlPath) {
  const extra = resolveHeaders(headerRules, urlPath);
  const notFoundFile = path.join(ROOT, '404.html');
  let body = Buffer.from('Not Found\n', 'utf8');
  let contentType = 'text/plain; charset=utf-8';
  try {
    if (fs.statSync(notFoundFile).isFile()) {
      body = fs.readFileSync(notFoundFile);
      contentType = 'text/html; charset=utf-8';
    }
  } catch { /* sin 404.html: fallback texto plano */ }
  res.writeHead(404, {
    'Content-Type': contentType,
    'Content-Length': body.length,
    'Cache-Control': 'no-store', // si _headers define Cache-Control para la ruta (/* lo hace), manda _headers
    ...extra,
  });
  if (method === 'HEAD') res.end();
  else res.end(body);
}

function log(method, urlPath, status, extra) {
  console.log(`[${new Date().toISOString()}] ${method} ${urlPath} -> ${status}${extra ? ' ' + extra : ''}`);
}

const server = http.createServer((req, res) => {
  const method = (req.method || 'GET').toUpperCase();
  const rawUrl = req.url || '/';
  let urlPath;
  try {
    urlPath = decodeURIComponent(new URL(rawUrl, 'http://127.0.0.1').pathname);
  } catch {
    log(method, rawUrl, 400);
    sendText(res, 400, 'Bad Request\n', method);
    return;
  }

  if (method !== 'GET' && method !== 'HEAD') {
    log(method, urlPath, 405);
    sendText(res, 405, 'Method Not Allowed\n', method, { Allow: 'GET, HEAD' });
    return;
  }

  const lower = urlPath.toLowerCase();
  // Archivos de configuración de Pages: nunca como contenido → inexistente (404.html)
  if (lower === '/_headers' || lower === '/_redirects') {
    log(method, urlPath, 404);
    sendNotFound(res, method, urlPath);
    return;
  }

  // Resolver dentro de ROOT
  const rel = urlPath.replace(/\\/g, '/').replace(/^\/+/, '');
  let target = path.resolve(ROOT, rel);
  const rootLower = ROOT.toLowerCase();
  if (target.toLowerCase() !== rootLower && !target.toLowerCase().startsWith(rootLower + path.sep)) {
    log(method, urlPath, 403, '(outside root)');
    sendText(res, 403, 'Forbidden\n', method);
    return;
  }

  let stat;
  try {
    stat = fs.statSync(target);
    if (stat.isDirectory()) {
      target = path.join(target, 'index.html');
      stat = fs.statSync(target);
    }
  } catch {
    log(method, urlPath, 404);
    sendNotFound(res, method, urlPath);
    return;
  }
  if (!stat.isFile()) {
    log(method, urlPath, 404);
    sendNotFound(res, method, urlPath);
    return;
  }

  const ext = path.extname(target).toLowerCase();
  const contentType = MIME[ext] || 'application/octet-stream';
  const extra = resolveHeaders(headerRules, urlPath);

  const baseHeaders = {
    'Content-Type': contentType,
    'Accept-Ranges': 'bytes',
    // Las cabeceras de _headers mandan; si no definen Cache-Control, no-store en local.
    'Cache-Control': 'no-store',
    ...extra,
  };

  // Range (single range)
  const rangeHeader = req.headers.range;
  if (typeof rangeHeader === 'string') {
    const m = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
    if (m) {
      let start;
      let end;
      if (m[1] === '' && m[2] !== '') {
        const suffix = Number(m[2]);
        start = Math.max(0, stat.size - suffix);
        end = stat.size - 1;
      } else {
        start = m[1] === '' ? 0 : Number(m[1]);
        end = m[2] === '' ? stat.size - 1 : Math.min(Number(m[2]), stat.size - 1);
      }
      if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start >= stat.size) {
        log(method, urlPath, 416);
        sendText(res, 416, 'Range Not Satisfiable\n', method, { 'Content-Range': `bytes */${stat.size}` });
        return;
      }
      const length = end - start + 1;
      log(method, urlPath, 206, `(${start}-${end}/${stat.size})`);
      res.writeHead(206, { ...baseHeaders, 'Content-Range': `bytes ${start}-${end}/${stat.size}`, 'Content-Length': length });
      if (method === 'HEAD') {
        res.end();
        return;
      }
      const stream = fs.createReadStream(target, { start, end });
      stream.on('error', () => res.destroy());
      stream.pipe(res);
      return;
    }
  }

  log(method, urlPath, 200);
  res.writeHead(200, { ...baseHeaders, 'Content-Length': stat.size });
  if (method === 'HEAD') {
    res.end();
    return;
  }
  const stream = fs.createReadStream(target);
  stream.on('error', () => res.destroy());
  stream.pipe(res);
});

server.on('error', (err) => {
  console.error(`[serve-dist] error: ${err.message}`);
  process.exit(1);
});

server.listen(args.port, args.host, () => {
  console.log(`[serve-dist] http://${args.host}:${args.port} root=${ROOT} (headers de _headers aplicadas; GET/HEAD; Range)`);
});

process.on('SIGINT', () => server.close(() => process.exit(0)));
process.on('SIGTERM', () => server.close(() => process.exit(0)));
