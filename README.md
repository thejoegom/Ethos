# Ethos Clinical — sitio web (Astro)

Reconstrucción fiel del sitio one-page de **Ethos Clinical** (`D:\WEBI\Ethos`: HTML + CSS + JS estáticos) como proyecto **Astro** estático con **Tailwind CSS v4** (sin Preflight), optimización de imágenes con `astro:assets`, fuentes Inter self-hosted, SEO técnico, CSP estricta para Cloudflare Pages y envío del formulario vía `mailto:`.

> **Fidelidad primero:** diseño, copy, enlaces, medidas y comportamiento son idénticos al snapshot original (baseline de Fase 2). Incluso se replican a propósito sus dos defectos reales (ver *Decisiones*).

---

## Stack y versiones

| Paquete | Versión | Uso |
|---|---|---|
| `astro` | 7.5.3 | Framework estático (`output: 'static'`) |
| `@astrojs/check` + `typescript` | 0.9.12 + 6.0.3 | `astro check` (0 errores / 0 warnings) |
| `tailwindcss` + `@tailwindcss/vite` | 4.3.5 | Tokens (`@theme`) y utilidades, **sin Preflight** |
| `@astrojs/sitemap` | 3.7.8 | `sitemap-index.xml` + `sitemap-0.xml` |
| `sharp` | 0.35.6 | Optimización de imágenes (dependencia opcional de Astro, no declarada aparte) |

- **Node:** `.nvmrc` = `22.24.0` (pin exacto; `actions/setup-node` lo acepta); `engines.node` = `>=22.23.4` (requisito de Astro 7.5.3). En esta máquina se usó Node v22.24.0 portable.
- Sin librerías de UI, animación, iconos ni frameworks cliente: el JS es TypeScript vanilla (~3 KB) y los SVG son componentes `.astro` con el markup original.

---

## Estructura

```
src/
  config/site.ts              SITE_URL (dominio provisional único) + metadatos
  data/content.ts             Copy literal tipado (interfaces + literales del baseline)
  styles/global.css           Tailwind v4 (theme + utilities, sin Preflight) + CSS original íntegro
  styles/fonts.css            35 @font-face de Inter (7 woff2 variables, self-hosted)
  assets/fonts/*.woff2        7 woff2 (mismos archivos del baseline)
  assets/images/              9 imágenes fuente (8 usadas + logo; ver Assets)
  layouts/BaseLayout.astro    <head>: SEO, OG/Twitter, favicons, preload fuente, JSON-LD
  components/                 Header, Hero, Nosotros, Investigacion, Software,
                              Equipamiento, Soporte, Footer, ContactModal
  components/icons/           Settings, FileText, BarChart, Wrench, LinkedIn, Google (SVG originales)
  pages/index.astro           Orden: Header → Hero → Nosotros → Investigación → Software →
                              Equipamiento → Soporte → Footer → ContactModal
  pages/404.astro             Página 404 mínima (Fase 5) → dist/404.html (la sirve Cloudflare Pages
                              con status 404 en rutas inexistentes; sin scripts/JSON-LD/estilos inline)
  scripts/main.ts             Interacciones (reveal, contadores, nav activo, modal, fecha/hora, submit)
  scripts/mailto.ts           Lógica pura de la URL mailto (testeable sin abrir el correo)
public/
  _headers _redirects robots.txt
  favicon.ico favicon-32x32.png favicon-16x16.png apple-touch-icon.png
  og-image.jpg                (1200×675, frame 0 de hero-video.mp4)
  media/hero-video.mp4        (copia byte-idéntica del original)
scripts/
  verify-csp-hash.mjs         Verificación postbuild (index.html: CSP/JSON-LD/inline/URLs + 404.html)
  serve-dist.mjs              Servidor local de QA: aplica dist/_headers (unión con coma + detach), Range, MIME y 404.html
  test-mailto.mjs             Test unitario de buildMailtoUrl (no abre el cliente de correo)
.github/workflows/deploy.yml  Deploy a Cloudflare Pages (proyecto ethospage)
```

---

## Comandos

```bash
npm ci                 # instalar (Node >= 22.23.4)
npm run dev            # desarrollo (astro dev)
npm run build          # build + postbuild: verify-csp-hash.mjs
npm run check          # astro check (debe dar 0 errores / 0 warnings)
npm run test:mailto    # test unitario de la URL mailto (sin navegador)
npm run preview        # astro preview (dist/)
npm run serve:dist     # servidor QA local en http://127.0.0.1:4180 aplicando dist/_headers
#   opciones: node scripts/serve-dist.mjs --port 4180 --host 127.0.0.1 --root dist
```

`npm run build` ejecuta automáticamente `postbuild` (`scripts/verify-csp-hash.mjs`, **23 checks**), que valida `dist/index.html` (16 checks: 1 JSON-LD, 0 JS inline/externo no permitido, 0 `<style>`/`style=""`/`on*=`, 0 `mail.php`, allowlist de URLs/enlaces, `script-src` sin `'unsafe-inline'`/`'unsafe-eval'`, CSP con `style-src 'self'` y hash del JSON-LD == `sha256` en `dist/_headers`) y `dist/404.html` (7 checks: existe, 0 `<script>`, 0 `<style>`, 0 `style=""`, 0 `on*=`, 0 URLs externas de recursos, 0 `mail.php`; sin exigir JSON-LD). Antes de parsear tags elimina comentarios HTML (`<!-- ... -->`).

---

## Decisiones

1. **Dominio provisional único (`SITE_URL`).** El dominio real está expirado; se usa `https://ethos-clinical.com` como dominio provisional. Se define en `src/config/site.ts` (`SITE_URL`) y de ahí se alimentan `site` de Astro (sitemap), `canonical`, Open Graph, Twitter Card y JSON-LD. Único otro archivo con el dominio literal: `public/robots.txt` (línea `Sitemap:`), que debe cambiarse junto con `SITE_URL` cuando exista el dominio final. **A-1 (mitigación provisional):** `public/_headers` incluye la regla oficial `https://:project.pages.dev/*` → `X-Robots-Tag: noindex`, de modo que solo los hosts `*.pages.dev` quedan fuera de índice mientras el dominio siga expirado; el dominio propio futuro (cuando se adjunte) queda indexable. **Antes de producción** hay que renovar/registrar el dominio y DNS, o cambiar `SITE_URL` + `public/robots.txt` + `CONTACT_EMAIL`/`site.email` y regenerar el hash CSP (el postbuild imprime el token nuevo).
2. **Dos defectos del baseline replicados a propósito** (para fidelidad 1:1):
   - **Header desbordado a 1024 px** (≥992 px con ancho < ~1110 px): el CTA se encoge a 2 líneas y se recorta ~36.8 px fuera del viewport (bbox `right = 1060.81`), sin `overflow-x: hidden`.
   - **Overflow horizontal de 1 px a 390 px**: `.float-caption.cta-style` (`right: -20px`) sobresale 0.5 px → `scrollWidth = 391`.
3. **Modal de contacto igual, envío con `mailto:`.** Misma UI y mismos campos; al enviar (válido) se construye `mailto:contacto@ethos-clinical.com?subject=Solicitud de información — {servicio}&body=...` (`src/scripts/mailto.ts`), se asigna a `window.location.href`, se muestra el aviso y se cierra/resetea el formulario. Sin `fetch`, sin `mail.php`. El test unitario `npm run test:mailto` valida la URL sin abrir el cliente de correo.
4. **Video byte-idéntico.** `public/media/hero-video.mp4` es copia exacta del original (18,264,681 bytes = 17.4 MiB, sha256 `f6c9e9c47ecca2842f7799cf42886ec3c57beaab416473894e7a5e0bb4521565`, sin faststart). **Pendiente** optimizarlo (faststart/recodificación) con OK del cliente.
5. **Imágenes optimizadas con `astro:assets`.** Logo del header y del footer: `<img>` con el **PNG original** 2478×578 sin transformar (103,051 B, un solo request compartido; único candidato que da 0 px de diff frente al baseline; `eager` en header, `lazy` en footer). Resto: `<Picture>` con AVIF + WebP y fallback JPG/PNG, `widths`/`sizes` ajustados en QA Fase 4 al tamaño realmente pintado (cards de investigación `sizes="736px"` con 800w; about 850w; mri 707px≥992px; monitoreo nativo 836w; dashboard 640w/420w; `quality` 85–95). `img/image_277abe.jpg` (PNG real con extensión `.jpg`) se copió como `src/assets/images/expertise.png`; se omitieron `imagenologia.jpg` (duplicado) y `image_286684.jpg` (fallback inexistente). Las 2 tarjetas bento que eran `background-image` inline pasaron a `<img>` reales con `alt=""` (decorativas; el texto visible está en `h3`/`p`): única adición de copy/alt.
6. **Favicon derivado del logo.** Se recorta el isotipo circular izquierdo de `logo.png` (bbox de alfa x 7–542, y 31–504) y se centra en un lienzo cuadrado 600×600 con fondo blanco (el logo original vive sobre blanco); se escala con Lanczos a `favicon-32x32.png`, `favicon-16x16.png`, `apple-touch-icon.png` (180) y `favicon.ico` (PNG 16+32 embebidos). Sin redibujar la marca.
7. **`og-image.jpg`.** 1200×675 JPEG (calidad 0.9) extraído del frame 0 de `hero-video.mp4` con Chromium/Canvas (sin overlay ni texto).
8. **JSON-LD + hash CSP.** `BaseLayout.astro` emite un único `<script type="application/ld+json">` (schema.org `Organization` con datos reales; `logo` es la URL absoluta del logo construida en build). `public/_headers` incluye su `sha256` en `script-src`. **Si cambia el JSON-LD** (p. ej. `SITE_URL` o `site.ts`): ejecutar `npm run build`; el postbuild fallará e imprimirá el hash nuevo; pegarlo en `public/_headers` (`script-src 'self' 'sha256-...'`) y reconstruir. Con `vite.build.assetsInlineLimit: 0` y `build.inlineStylesheets: 'never'` se garantiza cero JS/CSS inline.
9. **Sin redirects 301 + página 404 (Fase 5).** El sitio original era estático one-page (no hubo WordPress ni URLs legacy): `public/_redirects` contiene solo un comentario. `src/pages/404.astro` genera `dist/404.html` (mínima: logo, `h1` "404 — Página no encontrada", texto y enlace `href="/"` "Volver al inicio"; `lang="es-MX"`, `<title>Página no encontrada | Ethos Clinical</title>`, `meta robots noindex`, favicons, CSS self-hosted `/_astro/*.css`, `noindex`; **sin** scripts, JSON-LD, `<style>`, `style=` ni URLs externas). Motivo (D-1): sin `404.html`, Cloudflare Pages devolvía **200 con la home** en cualquier ruta inexistente (soft-404). No entra en el sitemap (sigue con 1 sola URL).
10. **CSS fiel + Tailwind v4 sin Preflight.** `global.css` importa solo `tailwindcss/theme.css` y `tailwindcss/utilities.css` en capas, define tokens de marca en `@theme` y conserva **todo** el CSS original sin capa (mismos selectores, orden y valores). Adiciones técnicas mínimas marcadas `[Fase 3]`: `picture { display: contents }` + `picture > source { display: none }`, `height: auto` en `.about-img-deco`/`.dashboard-img`, `aspect-ratio: 2478 / 578` en `.logo`/`.footer-logo` (los candidatos AVIF/WebP redondean la altura), `#software .btn-outline-accent { margin-top: 2rem }` (sustituye el `style` inline) y la utilidad Tailwind `h-[15px]` para el espaciador del modal. Adiciones `[Fase 4 QA]`: `aspect-ratio: 850 / 511` en `.about-img-deco` y `aspect-ratio: 1188 / 950` + `box-sizing: content-box; width: calc(100% - 4px)` en `.dashboard-img` (eliminan derivas subpíxel de layout por redondeo de candidatos; texto/layout 0% de diff).
11. **Cabeceras Cloudflare (`_headers`).** Semántica real de Pages: todas las reglas que coinciden se aplican **en orden** y, si una cabecera se repite, sus valores se **unen con coma** (no "gana la última"; así lo documenta Cloudflare y lo verifica `scripts/serve-dist.mjs`). `/*` aporta seguridad (HSTS, CSP, cabeceras de navegador) y fija el **`Cache-Control` por defecto** (`public, max-age=0, must-revalidate`) que heredan el HTML y las respuestas 404 (en Cloudflare las reglas casan por URL pedida: una ruta inexistente solo casa con `/*`, no con `/404.html`); cada regla específica (`/_astro/*`, `/media/*`, `/`, `/index.html`, `/favicon.ico`, `/favicon-32x32.png`, `/favicon-16x16.png`, `/apple-touch-icon.png`, `/og-image.jpg`) sustituye ese valor tras `! Cache-Control` (detach oficial: elimina lo acumulado por reglas anteriores antes de aplicar la siguiente). **HSTS:** `Strict-Transport-Security: max-age=31536000` **sin `includeSubDomains`** por ahora; se añadirá `includeSubDomains` cuando exista dominio propio y se confirme que todos los subdominios son HTTPS (si hay dudas, `max-age=300` inicial). **CSP:** `frame-src` incluye `https://www.youtube.com https://www.youtube-nocookie.com https://www.google.com` (permite YouTube en modo privacidad), `style-src 'self'`, hash del JSON-LD intacto. **A-1:** regla de host `https://:project.pages.dev/*` → `X-Robots-Tag: noindex` (patrón oficial con placeholder `:project`; `serve-dist` ignora en local las reglas con patrón de host porque no aplican a `127.0.0.1`). `scripts/serve-dist.mjs` reproduce esa misma semántica en local (unión con coma, detach, reglas de host ignoradas) y sirve `dist/404.html` con status **404** y cabeceras de `/*` en cualquier ruta inexistente (incluidas `/_headers`, `/_redirects`, `/mail.php` y variantes de mayúsculas, que en Cloudflare Pages tampoco existen → 404; ya no hay 403 especial para `mail.php`). Si en el futuro se usara Workers Static Assets o un dominio con Transform Rules, la alternativa es una Transform Rule en el dashboard que añada `X-Robots-Tag: noindex` solo al host `*.pages.dev`.

---

## Assets: antes → después

| Fuente | Original | Cargado a 1440 (final) | Cargado a 390 (final) |
|---|---:|---:|---:|
| `logo.png` | 103,051 B | 103,051 B (PNG original, compartido header+footer) | 103,051 B (PNG original) |
| `image_1966dd.jpg` | 85,842 B | 76,362 B (AVIF 850w) | 76,362 B (AVIF 850w) |
| `image_2706bb.jpg` | 238,990 B | 90,610 B (AVIF 800w) | 90,610 B (AVIF 800w) |
| `image_277abe.jpg` → `expertise.png` | 6,305,470 B | 63,568 B (AVIF 800w) | 63,568 B (AVIF 800w) |
| `image_286016.jpg` | 210,123 B | 73,445 B (AVIF 800w) | 73,445 B (AVIF 800w) |
| `image_196de6.png` (dashboard) | 501,586 B | 35,802 B (AVIF 640w) | 20,026 B (AVIF 420w) |
| `imagenologia-mri.jpg` | 149,006 B | 90,738 B (AVIF 860w) | 28,768 B (AVIF 420w) |
| `monitoreo.jpg` | 67,018 B | 63,265 B (AVIF 836x479 nativo) | 63,265 B (AVIF 836x479 nativo) |
| `anestesia.jpeg` | 208,434 B | 48,462 B (AVIF 480w) | 38,873 B (AVIF 420w) |

Total de imágenes cargadas por viewport (1 request por URL): **630.2 KB / 620.8 KB / 720.2 KB / 544.9 KB** (1440/1024/768/390) + ~73 KB de CSS/JS/fuente/favicon. El baseline original cargaba **7,685 KB** de imágenes (sin responsive). Detalle y evidencia en `D:\WEBI\_ethos-baseline\qa\qa-report.md`.

Cada imagen genera además variantes AVIF, WebP y fallback (JPG/PNG) para 2x/3x; el navegador elige la más adecuada. El build completo pesa ~29 MB, de los cuales 18.26 MB son el video sin optimizar.

---

## Deploy (Cloudflare Pages)

- **Cuenta:** healthcaresystems · **Proyecto Pages:** `ethospage` · **Directorio de salida:** `dist`
- **Nota sobre el nombre:** Cloudflare Pages **no acepta mayúsculas** en el nombre del proyecto; el nombre pedido `EthosPage` se normaliza a **`ethospage`** (todo el repo, workflow y comandos usan `ethospage`).
- **CI/CD:** `.github/workflows/deploy.yml` — `push` a `main` → **producción** (`--branch=main`); `workflow_dispatch` manual → **preview** (`--branch=preview`). Job con `timeout-minutes: 15`, `permissions: contents: read` y pasos `npm ci` → `npm run check` → `npm run test:mailto` → `npm run build` (postbuild verifica CSP hash) → `cloudflare/wrangler-action@v3` con `wranglerVersion: "3.90.0"` (evita el `npm i` sucio del runner; sin `--commit-dirty`) y `pages deploy dist --project-name=ethospage --branch=${{ github.event_name == 'push' && 'main' || 'preview' }}`. Requiere los secrets `CLOUDFLARE_API_TOKEN` (permiso **Pages:Edit**) y `CLOUDFLARE_ACCOUNT_ID` (cuenta **healthcaresystems**) — sin valores en el repo. Recomendado: activar branch protection en `main` (require PR/review) y fijar las actions por SHA cuando se decida actualizarlas (hoy `checkout@v4`, `setup-node@v4`, `wrangler-action@v3`).
- **Preview manual:** `npx wrangler@3.90.0 pages deploy dist --project-name=ethospage --branch=preview`
- **Producción manual:** `npx wrangler@3.90.0 pages deploy dist --project-name=ethospage --branch=main`
- **Deploy automático (Actions):** push a `main` → producción; Actions → *Run workflow* (`workflow_dispatch`) → preview.

---

## Fase 5 — Preview y producción

- **Preview validado:** `https://preview.ethospage.pages.dev` (1 deploy de preview) — proyecto `ethospage` (cuenta healthcaresystems), rama de producción `main`.
- **Producción esperada:** `https://ethospage.pages.dev` con `X-Robots-Tag: noindex` vía `public/_headers` (`https://:project.pages.dev/*`) hasta que exista dominio propio; el dominio futuro quedará indexable. Sin dominio todavía: `SITE_URL` sigue siendo `https://ethos-clinical.com` (provisional/expirado).
- **Decisiones del cliente (Fase 5):** sin dominio por ahora; `hero-video.mp4` **intacto** (18.26 MB, sin faststart). Limitaciones conocidas de Cloudflare Pages asumidas: ignora `Range` en el mp4 (responde 200 completo, sin `Accept-Ranges`; en local `serve-dist` sí emula `206` para QA); no se probó WebKit/Safari por decisión del cliente.
- **`404.html` añadido (D-1):** sin él Pages devolvía 200 con la home en cualquier ruta inexistente (soft-404). Ahora Pages sirve `dist/404.html` con status 404; incluye `meta robots noindex`, `Cache-Control: public, max-age=0, must-revalidate` (heredado de `/*`) y cabeceras de seguridad, y no está en el sitemap (1 sola URL).
- **Impacto en el build de la home:** el contenido de `dist/_astro/*.css` es byte-idéntico (sha256 `185e191e…`); al añadir la segunda página, Astro renombra el chunk CSS compartido (`index.DqCoAse1.css` → `logo.DqCoAse1.css`), único cambio en `dist/index.html`; JS/imágenes/fuentes y el diff visual de la home no cambian (alturas 4493/5006/7082/7437 y diff 0.541%/0.695%/0.454%/0.382%).

---

## Créditos

Contenido, diseño y marca originales de **Ethos Clinical**. El crédito **"Desarrollado por webi.mx"** del footer se preserva tal cual (enlace a `https://webi.mx`).

---

## Pendientes

- Dominio/email **expirados (A-1)**: antes de producción con dominio propio hay que renovarlo/registrarlo o cambiar `SITE_URL` (`src/config/site.ts`), `Sitemap:` (`public/robots.txt`), `CONTACT_EMAIL` (`src/scripts/mailto.ts`) y `site.email`, y regenerar el hash CSP de `public/_headers` (el postbuild falla e imprime el token nuevo). Mientras tanto, `*.pages.dev` va con `X-Robots-Tag: noindex` vía `_headers`.
- HSTS: añadir `includeSubDomains` a `Strict-Transport-Security` cuando exista dominio propio y se confirme que todos los subdominios son HTTPS.
- Commit/push a `https://github.com/thejoegom/Ethos` (lo hace SecDevOps); branch protection en `main` y pin por SHA de las actions (opcional; hoy `checkout@v4`, `setup-node@v4`, `wrangler-action@v3` con `wranglerVersion: "3.90.0"`).
- Optimización de `hero-video.mp4` (faststart/recodificación) solo si algún día se aprueba; mientras tanto se asume la limitación de Pages con `Range` (200 completo).
- Enlaces muertos preservados (`href="#"`, LinkedIn `#`) tal como estaban en el original (los 4 enlaces `target="_blank"` ya llevan `rel="noopener noreferrer"` — M-2 aplicado en Fase 4).
- Dependencias (`npm audit`): 4 vulnerabilidades `moderate` en la cadena **solo de build** (`astro → svgo → css-select → css-what`); el sitio estático no ejecuta nada en runtime. **No** aplicar `npm audit fix --force` (bajaría Astro 7→5); vigilar actualización upstream de Astro/SVGO.
- QA Fase 4 y Fase 5 (diff visual, interacción, cabeceras, SEO, cierre SecDevOps y 404) documentado en `D:\WEBI\_ethos-baseline\qa\` (`qa-report.md`, `404\404-report.json`).
