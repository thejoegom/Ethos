#!/usr/bin/env node
/**
 * Verificación postbuild de Ethos Clinical (Node puro, sin dependencias).
 *
 * Falla (exit 1) si en dist/index.html:
 *  - no hay exactamente 1 <script type="application/ld+json"> (JSON-LD),
 *  - hay cualquier otro <script> sin src (JS inline) o con src externo,
 *  - hay <style> inline, atributos style="..." o atributos on*=,
 *  - hay referencias a mail.php,
 *  - hay URLs externas en recursos (src/srcset/poster/link href salvo canonical),
 *  - algún <a href> externo no está en la allowlist de enlaces preservados,
 *  - script-src de la CSP contiene 'unsafe-inline' o 'unsafe-eval',
 *  - la CSP no fija style-src 'self',
 *  - el sha256 (base64) del contenido EXACTO del JSON-LD no está en script-src
 *    de la Content-Security-Policy de dist/_headers.
 *
 * Además valida dist/404.html (Fase 5): debe existir y tener 0 <script>, 0 <style>,
 * 0 atributos style="...", 0 atributos on*=, 0 URLs externas de recursos y 0 mail.php
 * (no se le exige JSON-LD ni hash CSP).
 *
 * Los comentarios HTML (<!-- ... -->) se eliminan antes de parsear tags/scripts
 * para evitar falsos positivos/negativos.
 *
 * Uso: node scripts/verify-csp-hash.mjs   (también corre como postbuild)
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const HTML_PATH = path.join(DIST, 'index.html');
const HEADERS_PATH = path.join(DIST, '_headers');
const NOT_FOUND_PATH = path.join(DIST, '404.html');

/** Enlaces <a href> preservados del baseline (decisión aprobada). */
const ALLOWED_EXTERNAL_LINKS = new Set([
  'https://ethos-clinical.com',
  'https://ethos-clinical.com/',
  'https://www.google.com/search?q=ethos-clinical.com',
  'https://webi.mx',
  'https://webi.mx/',
]);
const ALLOWED_LINK_PREFIXES = ['#', 'mailto:contacto@ethos-clinical.com', 'tel:+525554377404'];
const CANONICAL_URL = 'https://ethos-clinical.com/';

const errors = [];
let checks = 0;
function check(cond, msg) {
  checks++;
  if (!cond) errors.push(msg);
}

if (!fs.existsSync(HTML_PATH)) {
  console.error('FAIL: no existe dist/index.html (ejecuta `npm run build` primero).');
  process.exit(1);
}
const rawHtml = fs.readFileSync(HTML_PATH, 'utf8');
// Elimina comentarios HTML antes de parsear tags/scripts (no cuentan como markup real).
const html = rawHtml.replace(/<!--[\s\S]*?-->/g, '');
const headers = fs.existsSync(HEADERS_PATH) ? fs.readFileSync(HEADERS_PATH, 'utf8') : '';

/* ------------------------------ 1. JSON-LD ------------------------------- */
const scriptRe = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
const scripts = [];
for (let m = scriptRe.exec(html); m !== null; m = scriptRe.exec(html)) {
  scripts.push({ attrs: m[1] ?? '', content: m[2] ?? '' });
}
const isJsonLd = (attrs) => /\btype\s*=\s*["']application\/ld\+json["']/i.test(attrs);
const ldScripts = scripts.filter((s) => isJsonLd(s.attrs));
check(ldScripts.length === 1, `debe haber exactamente 1 <script type="application/ld+json"> (hay ${ldScripts.length})`);

/* --------------------- 2. Scripts externos, sin inline ------------------- */
for (const s of scripts) {
  if (isJsonLd(s.attrs)) continue;
  const src = /\bsrc\s*=\s*["']([^"']+)["']/i.exec(s.attrs);
  check(src !== null, 'hay un <script> sin src (JS inline prohibido por CSP script-src \'self\')');
  if (src) {
    check(src[1].startsWith('/') && !src[1].startsWith('//'), `<script src> debe ser local: ${src[1]}`);
  }
  check(s.content.trim() === '', 'un <script> con src tiene contenido inline');
}

/* --------------------------- 3. Tags y atributos -------------------------- */
const tags = html.match(/<[a-zA-Z][^>]*>/g) ?? [];
const attrRe = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;

let styleAttrCount = 0;
let inlineStyleTags = 0;
let onAttrCount = 0;
const externalViolations = [];

for (const tag of tags) {
  const tagName = (/^<([a-zA-Z][a-zA-Z0-9-]*)/.exec(tag)?.[1] ?? '').toLowerCase();
  if (/\sstyle\s*=/i.test(tag)) {
    styleAttrCount++;
    errors.push(`atributo style="" prohibido: ${tag.slice(0, 120)}`);
  }
  if (/<style\b/i.test(tag)) inlineStyleTags++;
  if (/\son[a-z]+\s*=/i.test(tag)) {
    onAttrCount++;
    errors.push(`atributo on*= prohibido: ${tag.slice(0, 120)}`);
  }
  // Atributos (parse simple; los valores del sitio no contienen `>`)
  const attrs = {};
  for (let a = attrRe.exec(tag); a !== null; a = attrRe.exec(tag)) {
    const name = (a[1] ?? '').toLowerCase();
    attrs[name] = a[2] ?? a[3] ?? '';
  }
  attrRe.lastIndex = 0;

  const isExternal = (u) => /^(https?:)?\/\//i.test(u);
  for (const key of ['src', 'poster', 'action', 'formaction']) {
    const val = attrs[key];
    if (val === undefined) continue;
    if (key === 'action' || key === 'formaction') {
      if (val !== '' && !val.startsWith('/') && !val.startsWith('#')) externalViolations.push(`<${tagName} ${key}="${val}">`);
    } else if (isExternal(val) || val.startsWith('data:')) {
      externalViolations.push(`<${tagName} ${key}="${val}">`);
    }
  }
  if (attrs.srcset !== undefined) {
    for (const candidate of attrs.srcset.split(',')) {
      const url = candidate.trim().split(/\s+/)[0] ?? '';
      if (!url.startsWith('/') || url.startsWith('//')) externalViolations.push(`<${tagName} srcset> URL no local: ${url}`);
    }
  }
  if (attrs.href !== undefined) {
    const href = attrs.href;
    if (tagName === 'a') {
      const ok = ALLOWED_LINK_PREFIXES.some((p) => href.startsWith(p)) || ALLOWED_EXTERNAL_LINKS.has(href);
      if (!ok) externalViolations.push(`<a href="${href}"> fuera de la allowlist de enlaces preservados`);
    } else if (tagName === 'link') {
      const isLocal = href.startsWith('/') && !href.startsWith('//');
      const isCanonical = (attrs.rel ?? '').toLowerCase() === 'canonical' && href === CANONICAL_URL;
      if (!isLocal && !isCanonical) externalViolations.push(`<link href="${href}"> recurso externo o no permitido`);
    } else if (isExternal(href)) {
      externalViolations.push(`<${tagName} href="${href}"> URL externa`);
    }
  }
}
check(inlineStyleTags === 0, `hay ${inlineStyleTags} etiqueta(s) <style> inline`);
check(styleAttrCount === 0, `hay ${styleAttrCount} atributo(s) style=""`);
check(onAttrCount === 0, `hay ${onAttrCount} atributo(s) on*=`);

/* ------------------------------ 4. mail.php ------------------------------- */
check(!/mail\.php/i.test(html), 'dist/index.html referencia mail.php');

/* --------------------------- 5. Recursos externos ------------------------- */
for (const v of externalViolations) errors.push(`URL externa no permitida: ${v}`);
check(externalViolations.length === 0, `hay ${externalViolations.length} URL(s) externas no permitidas en recursos/enlaces`);

/* ------------------- 6. Hash sha256 del JSON-LD en _headers ---------------- */
let hash = '';
let cspToken = '';
if (ldScripts.length === 1) {
  const content = ldScripts[0].content;
  hash = crypto.createHash('sha256').update(content, 'utf8').digest('base64');
  cspToken = `'sha256-${hash}'`;
  check(fs.existsSync(HEADERS_PATH), 'no existe dist/_headers');
  const cspLine = headers.split(/\r?\n/).find((line) => /^\s*Content-Security-Policy\s*:/i.test(line)) ?? '';
  const scriptSrc = /script-src([^;]*)/i.exec(cspLine)?.[1] ?? '';
  check(cspLine !== '', 'dist/_headers no define Content-Security-Policy');
  check(scriptSrc.trim() !== '', 'dist/_headers no define script-src en Content-Security-Policy');
  check(scriptSrc.includes(cspToken), `dist/_headers no contiene ${cspToken} en script-src`);
  check(!/unsafe-inline|unsafe-eval/i.test(scriptSrc), "script-src no debe incluir 'unsafe-inline' ni 'unsafe-eval'");
  check(cspLine.includes("default-src 'self'"), 'dist/_headers no define default-src \'self\'');
  check(/style-src\s+'self'(\s|;|$)/i.test(cspLine), "la CSP debe fijar style-src 'self'");
}

/* ---------------------- 7. dist/404.html (Fase 5, D-1) -------------------- */
{
  check(fs.existsSync(NOT_FOUND_PATH), 'debe existir dist/404.html (página 404 mínima; Cloudflare Pages la sirve en rutas inexistentes)');
  if (fs.existsSync(NOT_FOUND_PATH)) {
    const h404 = fs.readFileSync(NOT_FOUND_PATH, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
    const tags404 = h404.match(/<[a-zA-Z][^>]*>/g) ?? [];
    let styleAttr404 = 0, onAttr404 = 0, extRes404 = 0;
    const extDetail404 = [];
    for (const tag of tags404) {
      if (/\sstyle\s*=/i.test(tag)) { styleAttr404++; errors.push(`404.html: atributo style="" prohibido: ${tag.slice(0, 120)}`); }
      if (/\son[a-z]+\s*=/i.test(tag)) { onAttr404++; errors.push(`404.html: atributo on*= prohibido: ${tag.slice(0, 120)}`); }
      const tagName = (/^<([a-zA-Z][a-zA-Z0-9-]*)/.exec(tag)?.[1] ?? '').toLowerCase();
      const attrs = {};
      const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
      for (let a = re.exec(tag); a !== null; a = re.exec(tag)) attrs[(a[1] ?? '').toLowerCase()] = a[2] ?? a[3] ?? '';
      const isExt = (u) => /^(https?:)?\/\//i.test(u);
      for (const key of ['src', 'poster', 'action', 'formaction']) {
        const val = attrs[key];
        if (val === undefined) continue;
        if (isExt(val) || val.startsWith('data:')) { extRes404++; extDetail404.push(`<${tagName} ${key}="${val}">`); }
      }
      if (attrs.srcset !== undefined) {
        for (const c of attrs.srcset.split(',')) {
          const url = c.trim().split(/\s+/)[0] ?? '';
          if (!url.startsWith('/') || url.startsWith('//')) { extRes404++; extDetail404.push(`<${tagName} srcset> ${url}`); }
        }
      }
      if (attrs.href !== undefined) {
        const href = attrs.href;
        const okLocal = href.startsWith('/') && !href.startsWith('//');
        const okAnchor = href.startsWith('#');
        const okSpecial = tagName === 'link' ? okLocal : tagName === 'a' ? (okLocal || okAnchor) : !isExt(href);
        if (!okSpecial) { extRes404++; extDetail404.push(`<${tagName} href="${href}">`); }
      }
    }
    for (const d of extDetail404) errors.push(`404.html: URL externa no permitida: ${d}`);
    const scripts404 = (h404.match(/<script\b/gi) ?? []).length;
    const styleTags404 = (h404.match(/<style\b/gi) ?? []).length;
    check(scripts404 === 0, `404.html no debe tener <script> (hay ${scripts404})`);
    check(styleTags404 === 0, `404.html no debe tener <style> inline (hay ${styleTags404})`);
    check(styleAttr404 === 0, `404.html no debe tener atributos style="" (hay ${styleAttr404})`);
    check(onAttr404 === 0, `404.html no debe tener atributos on*= (hay ${onAttr404})`);
    check(extRes404 === 0, `404.html no debe tener URLs externas de recursos (hay ${extRes404})`);
    check(!/mail\.php/i.test(h404), '404.html no debe referenciar mail.php');
  }
}

/* -------------------------------- Reporte -------------------------------- */
if (errors.length > 0) {
  console.error(`FAIL verify-csp-hash — ${checks} checks, ${errors.length} error(es):`);
  for (const e of errors) console.error(`  - ${e}`);
  if (hash) {
    console.error(`\nHash actual del JSON-LD: ${hash}`);
    console.error(`Token CSP esperado:     ${cspToken}`);
    console.error('Actualiza public/_headers con ese token en script-src y vuelve a ejecutar `npm run build`.');
  }
  process.exit(1);
}
console.log(`OK verify-csp-hash — ${checks} checks, 0 errores.`);
console.log(`JSON-LD sha256 (base64): ${hash}`);
console.log(`CSP script-src token:    ${cspToken}`);
