/**
 * Configuración única del sitio Ethos Clinical.
 *
 * SITE_URL es el dominio provisional aprobado (el dominio real está expirado).
 * Se usa para: `site` de Astro (sitemap), canonical, Open Graph, Twitter Card,
 * JSON-LD y URL absoluta del logo en JSON-LD.
 * Único otro lugar con el dominio literal: `public/robots.txt` (línea Sitemap).
 */
export const SITE_URL = 'https://ethos-clinical.com';

export interface PostalAddress {
  readonly streetAddress: string;
  readonly addressLocality: string;
  readonly postalCode: string;
  readonly addressCountry: string;
}

export interface SiteConfig {
  readonly name: string;
  readonly url: string;
  readonly lang: string;
  readonly locale: string;
  readonly title: string;
  readonly description: string;
  readonly email: string;
  readonly telephone: string;
  readonly telephoneHref: string;
  readonly themeColor: string;
  readonly address: PostalAddress;
  readonly ogImage: { readonly path: string; readonly width: number; readonly height: number };
}

export const site: SiteConfig = {
  name: 'Ethos Clinical',
  url: SITE_URL,
  lang: 'es-MX',
  locale: 'es_MX',
  title: 'Ethos Clinical | Soluciones Integrales en Salud',
  description: 'Expertos en equipamiento médico, software hospitalario e investigación clínica.',
  email: 'contacto@ethos-clinical.com',
  telephone: '+52 55 5437 7404',
  telephoneHref: 'tel:+525554377404',
  themeColor: '#0B253A',
  address: {
    streetAddress: 'Calle Puente de Piedra 154 424, Torre 2, Col. Toriello Guerra',
    addressLocality: 'Tlalpan, Ciudad de México',
    postalCode: '14050',
    addressCountry: 'MX',
  },
  ogImage: { path: '/og-image.jpg', width: 1200, height: 675 },
};
