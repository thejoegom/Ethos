import type { ImageMetadata } from 'astro';

import aboutImage from '../assets/images/image_1966dd.jpg';
import researchEnsayos from '../assets/images/image_2706bb.jpg';
import researchExpertise from '../assets/images/expertise.png';
import researchRegulacion from '../assets/images/image_286016.jpg';
import dashboardImage from '../assets/images/image_196de6.png';
import imagenologiaImage from '../assets/images/imagenologia-mri.jpg';
import monitoreoImage from '../assets/images/monitoreo.jpg';
import anestesiaImage from '../assets/images/anestesia.jpeg';

/* -------------------------------------------------------------------------- */
/* Tipos                                                                      */
/* -------------------------------------------------------------------------- */

export interface NavItem {
  readonly href: string;
  readonly label: string;
}

export interface StatItem {
  readonly value: number;
  readonly plus: boolean;
  readonly label: string;
}

export interface AboutContent {
  readonly badge: string;
  readonly heading: string;
  readonly lead: string;
  readonly paragraphs: readonly [string, string, string];
  readonly image: ImageMetadata;
  readonly imageAlt: string;
  readonly stats: readonly [StatItem, StatItem, StatItem, StatItem];
}

export interface ResearchCard {
  readonly image: ImageMetadata;
  readonly alt: string;
  readonly title: string;
  readonly text: string;
  /** Clase de retardo original (vacía en la primera tarjeta). */
  readonly delayClass: string;
}

export interface ResearchContent {
  readonly badge: string;
  readonly heading: string;
  readonly intro: string;
  readonly cards: readonly [ResearchCard, ResearchCard, ResearchCard];
}

export interface SoftwareFeature {
  readonly title: string;
  readonly text: string;
}

export interface SoftwareContent {
  readonly badge: string;
  readonly heading: string;
  readonly lead: string;
  readonly intro: string;
  readonly features: readonly [SoftwareFeature, SoftwareFeature, SoftwareFeature];
  readonly cta: string;
  readonly image: ImageMetadata;
  readonly imageAlt: string;
  readonly caption: string;
}

export interface EquipmentCard {
  readonly image: ImageMetadata;
  readonly alt: string;
  readonly title: string;
  readonly text: string;
  /** Clases originales del contenedor `.bento-item`. */
  readonly itemClass: string;
  /** Clase original del medio (`.video-placeholder` o `.bento-bg`). */
  readonly mediaClass: 'video-placeholder' | 'bento-bg';
  /** [Fase 4 QA] Overrides opcionales de optimización por tarjeta (fidelidad vs baseline). */
  readonly imgWidths?: readonly number[];
  readonly imgSizes?: string;
  readonly imgQuality?: number;
}

export interface EquipmentContent {
  readonly heading: string;
  readonly cards: readonly [EquipmentCard, EquipmentCard, EquipmentCard];
}

export type SupportIcon = 'settings' | 'file-text' | 'bar-chart' | 'wrench';

export interface SupportCard {
  readonly title: string;
  readonly icon: SupportIcon;
}

export interface SupportContent {
  readonly heading: string;
  readonly intro: string;
  readonly cards: readonly [SupportCard, SupportCard, SupportCard, SupportCard];
}

export interface FooterLink {
  readonly label: string;
  readonly href: string;
  readonly external: boolean;
}

export interface FooterContent {
  readonly logoAlt: string;
  readonly taglineLine1: string;
  readonly taglineLine2: string;
  readonly socials: readonly [
    { readonly label: string; readonly href: string; readonly icon: 'linkedin' },
    { readonly label: string; readonly href: string; readonly icon: 'google' },
  ];
  readonly services: { readonly title: string; readonly links: readonly FooterLink[] };
  readonly products: { readonly title: string; readonly links: readonly FooterLink[] };
  readonly contact: {
    readonly title: string;
    readonly address: string;
    readonly emailLabel: string;
    readonly emailHref: string;
    readonly phoneLabel: string;
    readonly phoneHref: string;
    readonly websiteLabel: string;
    readonly websiteHref: string;
  };
  readonly bottom: {
    readonly copyright: string;
    readonly separator: string;
    readonly creditsLabel: string;
    readonly creditsHref: string;
  };
}

export interface ServiceOption {
  readonly value: string;
  readonly label: string;
}

export interface ModalTextField {
  readonly name: 'empresa' | 'nombre' | 'email' | 'telefono' | 'fecha' | 'hora';
  readonly type: 'text' | 'email' | 'tel';
  readonly placeholder: string;
}

export interface ModalContent {
  readonly closeGlyph: string;
  readonly heading: string;
  readonly company: ModalTextField;
  readonly representative: ModalTextField;
  readonly email: ModalTextField;
  readonly phone: ModalTextField;
  readonly date: ModalTextField;
  readonly time: ModalTextField;
  readonly serviceLabel: string;
  readonly serviceOptions: readonly [ServiceOption, ServiceOption, ServiceOption, ServiceOption];
  readonly submit: string;
}

/* -------------------------------------------------------------------------- */
/* Header                                                                     */
/* -------------------------------------------------------------------------- */

export const header = {
  logoAlt: 'Ethos Clinical',
  homeHref: '#inicio',
  nav: [
    { href: '#inicio', label: 'Inicio' },
    { href: '#nosotros', label: 'Nosotros' },
    { href: '#investigacion', label: 'Investigación' },
    { href: '#software', label: 'Software' },
    { href: '#equipamiento', label: 'Equipamiento' },
    { href: '#soporte', label: 'Soporte' },
  ] as readonly NavItem[],
  cta: {
    textMobile: 'INFORMACIÓN',
    textDesktop: 'SOLICITAR INFORMACIÓN',
  },
} as const;

/* -------------------------------------------------------------------------- */
/* Hero                                                                       */
/* -------------------------------------------------------------------------- */

export const hero = {
  titleLead: 'Innovación que ',
  titleHighlight: 'Transforma',
  titleTail: 'Vidas',
  paragraph: 'Integramos tecnología, investigación y experiencia clínica para el futuro de la salud.',
  cta: 'Descubrir Soluciones',
  videoSrc: '/media/hero-video.mp4',
} as const;

/* -------------------------------------------------------------------------- */
/* Nosotros                                                                   */
/* -------------------------------------------------------------------------- */

export const about: AboutContent = {
  badge: 'Nuestra Misión',
  heading: 'Excelencia en Gestión Hospitalaria',
  lead: 'Empresa mexicana con respaldo internacional.',
  paragraphs: [
    'Nos dedicamos a transformar vidas en el sector salud: desde estudios clínicos, venta de dispositivos médicos, hasta investigación y sistemas de calidad.',
    'Nuestra misión es simple: mejorar la vida de las personas a través de soluciones médicas, combinando investigación clínica y tecnología médica. Para lograrlo, mezclamos ciencia, soluciones clínicas e integramos equipos médicos de primera calidad.',
    'Implementamos software y procesos clínicos que se adaptan a las necesidades de cada comunidad, asegurando seguridad y facilidad de uso. Nuestro objetivo es ayudar tanto a médicos, hospitales y pacientes, para construir un futuro más saludable.',
  ],
  image: aboutImage,
  imageAlt: 'Consultoría Médica',
  stats: [
    { value: 15, plus: true, label: 'Años exp.' },
    { value: 735, plus: false, label: 'Equipos' },
    { value: 8500, plus: true, label: 'Pacientes' },
    { value: 110, plus: false, label: 'Socios' },
  ],
};

/* -------------------------------------------------------------------------- */
/* Investigación                                                              */
/* -------------------------------------------------------------------------- */

export const research: ResearchContent = {
  badge: 'Ciencia y Avance',
  heading: 'Investigación Clínica',
  intro: 'Desarrollamos el futuro de la medicina con rigor científico.',
  cards: [
    {
      image: researchEnsayos,
      alt: 'Ensayos',
      title: 'Ensayos por Especialidad',
      text: 'Diseño y ejecución de protocolos adaptados a diversas áreas terapéuticas.',
      delayClass: '',
    },
    {
      image: researchExpertise,
      alt: 'Expertise',
      title: 'Expertise Clínico',
      text: 'Equipo multidisciplinario dedicado al monitoreo y análisis de datos.',
      delayClass: 'delay-100',
    },
    {
      image: researchRegulacion,
      alt: 'Regulación',
      title: 'Cumplimiento Regulatorio',
      text: 'Apego estricto a normativas nacionales e internacionales (COFEPRIS, FDA).',
      delayClass: 'delay-200',
    },
  ],
};

/* -------------------------------------------------------------------------- */
/* Software                                                                   */
/* -------------------------------------------------------------------------- */

export const software: SoftwareContent = {
  badge: 'Ecosistema Digital',
  heading: 'Software Médico Integral',
  lead: 'La transformación digital de su hospital comienza aquí.',
  intro: 'Soluciones robustas para la gestión clínica y administrativa.',
  features: [
    { title: 'HIS / RIS / PACS', text: 'Venta e implementación de software médico hospitalario.' },
    { title: 'Implementación', text: 'Despliegue técnico y clínico personalizado.' },
    { title: 'Validación Clínica', text: 'Pruebas de usabilidad y seguridad de datos.' },
  ],
  cta: 'Cotizar Software',
  image: dashboardImage,
  imageAlt: 'Dashboard Software',
  caption: 'Dashboard Clínico',
};

/* -------------------------------------------------------------------------- */
/* Equipamiento                                                               */
/* -------------------------------------------------------------------------- */

export const equipment: EquipmentContent = {
  heading: 'Equipamiento de Alta Gama',
  cards: [
    {
      image: imagenologiaImage,
      // [Fase 3] Antes era un background-image en CSS (sin alt). Ahora es <img>
      // decorativa: el texto visible de la tarjeta está en h3 + p.
      alt: '',
      title: 'Imagenología',
      text: 'Diagnóstico preciso con tecnología de última generación.',
      itemClass: 'bento-item large fade-up video-card trigger-modal dark-overlay',
      mediaClass: 'video-placeholder',
    },
    {
      image: monitoreoImage,
      // [Fase 3] Antes era un background-image en CSS (sin alt). Decorativa.
      alt: '',
      title: 'Monitoreo',
      text: 'Signos vitales en tiempo real para cuidados críticos.',
      itemClass: 'bento-item fade-up delay-100 trigger-modal',
      mediaClass: 'bento-bg',
      // [Fase 4 QA] El original es 836x479 y se pinta con cover: servir el ancho nativo evita
      // reescalados dobles (el candidato pequeño disparaba el diff en 1024/390).
      imgWidths: [836],
      imgQuality: 85,
    },
    {
      image: anestesiaImage,
      alt: 'Anestesia',
      title: 'Anestesia',
      text: 'Seguridad y control total en quirófano.',
      itemClass: 'bento-item fade-up delay-200 trigger-modal',
      mediaClass: 'bento-bg',
    },
  ],
};

/* -------------------------------------------------------------------------- */
/* Soporte                                                                    */
/* -------------------------------------------------------------------------- */

export const support: SupportContent = {
  heading: 'Soporte Total 360°',
  intro: 'Acompañamiento integral para maximizar la eficiencia operativa.',
  cards: [
    { title: 'Ingeniería Biomédica', icon: 'settings' },
    { title: 'Consultoría Hospitalaria', icon: 'file-text' },
    { title: 'Gestión de Proyectos', icon: 'bar-chart' },
    { title: 'Soporte Técnico', icon: 'wrench' },
  ],
};

/* -------------------------------------------------------------------------- */
/* Footer                                                                     */
/* -------------------------------------------------------------------------- */

export const footer: FooterContent = {
  logoAlt: 'Logo',
  taglineLine1: 'Excelencia en Gestión Hospitalaria.',
  taglineLine2: 'Somos un aliado estratégico en el sector salud.',
  socials: [
    { label: 'LinkedIn', href: '#', icon: 'linkedin' },
    { label: 'Google', href: 'https://www.google.com/search?q=ethos-clinical.com', icon: 'google' },
  ],
  services: {
    title: 'Servicios',
    links: [
      { label: 'Investigación Clínica', href: '#investigacion', external: false },
      { label: 'Software Médico', href: '#software', external: false },
      { label: 'Equipamiento Médico', href: '#equipamiento', external: false },
      { label: 'Ingeniería Biomédica', href: '#', external: false },
      { label: 'Consultoría', href: '#', external: false },
    ],
  },
  products: {
    title: 'Productos',
    links: [
      { label: 'Imagenología', href: '#', external: false },
      { label: 'Monitoreo', href: '#', external: false },
      { label: 'Anestesia', href: '#', external: false },
      { label: 'HIS/RIS/PACS', href: '#', external: false },
    ],
  },
  contact: {
    title: 'Contacto',
    address: 'Calle Puente de Piedra 154 424, Torre 2, Col. Toriello Guerra, Ciudad de México, Tlalpan. C.P. 14050',
    emailLabel: 'contacto@ethos-clinical.com',
    emailHref: 'mailto:contacto@ethos-clinical.com',
    phoneLabel: 'Teléfono: 55 5437 7404',
    phoneHref: 'tel:+525554377404',
    websiteLabel: 'ethos-clinical.com',
    websiteHref: 'https://ethos-clinical.com',
  },
  bottom: {
    copyright: '© 2025 Ethos Clinical. Todos los derechos reservados.',
    separator: '|',
    creditsLabel: 'Desarrollado por webi.mx',
    creditsHref: 'https://webi.mx',
  },
};

/* -------------------------------------------------------------------------- */
/* Modal de contacto                                                          */
/* -------------------------------------------------------------------------- */

export const contactModal: ModalContent = {
  closeGlyph: '×',
  heading: 'Agendemos una Reunión',
  company: { name: 'empresa', type: 'text', placeholder: 'Empresa' },
  representative: { name: 'nombre', type: 'text', placeholder: 'Representante' },
  email: { name: 'email', type: 'email', placeholder: 'Correo' },
  phone: { name: 'telefono', type: 'tel', placeholder: 'Ingrese su teléfono' },
  date: { name: 'fecha', type: 'text', placeholder: 'Fecha sugerida' },
  time: { name: 'hora', type: 'text', placeholder: 'Hora sugerida' },
  serviceLabel: 'Seleccione la opción de interés:',
  serviceOptions: [
    { value: 'Investigacion', label: 'Investigación Clínica' },
    { value: 'Software', label: 'Software Médico' },
    { value: 'Equipamiento', label: 'Equipamiento Médico' },
    { value: 'Consultoria', label: 'Consultoría / Soporte' },
  ],
  submit: 'Enviar',
};
