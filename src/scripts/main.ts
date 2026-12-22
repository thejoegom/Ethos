/**
 * Ethos Clinical — interacciones del sitio (TypeScript estricto, vanilla).
 *
 * Réplica exacta de script.js del baseline:
 *  1. Reveal con IntersectionObserver (.fade-up, .fade-in, .stats-block) + contadores.
 *  2. Nav activo por scroll (umbral offsetTop - 200).
 *  3. Modal: apertura con .trigger-modal / #openModal, cierre por #closeModal y overlay.
 *  4. Fecha/hora: type text <-> date/time en focus/blur.
 *  5. Envío del formulario vía mailto:contacto@ethos-clinical.com (sin fetch, sin mail.php).
 *     La URL se construye con `buildMailtoUrl` (src/scripts/mailto.ts, lógica pura testeable).
 */

import { buildMailtoUrl, requestFromFormData, MAILTO_ALERT_MESSAGE } from './mailto';

const STATS_FINAL_OVERRIDES: Readonly<Record<number, string>> = { 8500: '+8.5k' };

/* -------------------------------------------------------------------------- */
/* 1. Animaciones scroll + 2. Contador animado                                */
/* -------------------------------------------------------------------------- */

function initRevealAndCounters(): void {
  let counterStarted = false;

  const startCounter = (): void => {
    if (counterStarted) return;
    const counters = document.querySelectorAll<HTMLElement>('.stat-number');
    counters.forEach((c) => {
      const target = Number(c.getAttribute('data-val') ?? '0');
      const isPlus = c.getAttribute('data-plus');
      let count = 0;
      const inc = target / 100;
      const updateCount = (): void => {
        count += inc;
        if (count < target) {
          c.innerText = Math.ceil(count) + (isPlus ? '+' : '');
          requestAnimationFrame(updateCount);
        } else {
          const override = STATS_FINAL_OVERRIDES[target];
          if (override !== undefined) c.innerText = override;
          else c.innerText = target + (isPlus ? '+' : '');
        }
      };
      updateCount();
    });
    counterStarted = true;
  };

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          if (entry.target.classList.contains('stats-block')) {
            startCounter();
          }
        } else {
          // Permite que el elemento vuelva a animarse al reingresar
          entry.target.classList.remove('visible');
        }
      });
    },
    { threshold: 0.15, rootMargin: '0px 0px -10% 0px' },
  );

  document.querySelectorAll('.fade-up, .fade-in, .stats-block').forEach((el) => observer.observe(el));
}

/* -------------------------------------------------------------------------- */
/* 3. Menú activo                                                            */
/* -------------------------------------------------------------------------- */

function initActiveNav(): void {
  const sections = document.querySelectorAll<HTMLElement>('section');
  const navLinks = document.querySelectorAll<HTMLAnchorElement>('.nav-link');

  window.addEventListener('scroll', () => {
    let current = '';
    sections.forEach((section) => {
      if (window.pageYOffset >= section.offsetTop - 200) {
        current = section.getAttribute('id') ?? '';
      }
    });
    navLinks.forEach((link) => {
      link.classList.remove('active');
      if ((link.getAttribute('href') ?? '').includes(current)) link.classList.add('active');
    });
  });
}

/* -------------------------------------------------------------------------- */
/* 4. Modal                                                                   */
/* -------------------------------------------------------------------------- */

function initModal(): void {
  const modal = document.getElementById('contactModal');
  const closeBtn = document.getElementById('closeModal');
  const form = document.getElementById('mainForm');
  if (!modal || !closeBtn || !(form instanceof HTMLFormElement)) return;

  const serviceSelect = form.querySelector<HTMLSelectElement>('select[name="servicio"]');
  if (!serviceSelect) return;

  const triggers = document.querySelectorAll<HTMLElement>('.trigger-modal, #openModal');
  triggers.forEach((trigger) => {
    trigger.addEventListener('click', () => {
      modal.classList.add('active');
      const serviceVal = trigger.getAttribute('data-service');
      if (serviceVal) serviceSelect.value = serviceVal;
      else serviceSelect.value = '';
    });
  });

  closeBtn.addEventListener('click', () => modal.classList.remove('active'));
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.remove('active');
  });
}

/* -------------------------------------------------------------------------- */
/* 5. Fecha / hora: type text <-> date/time (sustituye onfocus/onblur inline)  */
/* -------------------------------------------------------------------------- */

function initDateAndTimeFields(): void {
  const fecha = document.querySelector<HTMLInputElement>('#mainForm input[name="fecha"]');
  const hora = document.querySelector<HTMLInputElement>('#mainForm input[name="hora"]');

  if (fecha) {
    fecha.addEventListener('focus', () => {
      fecha.type = 'date';
    });
    fecha.addEventListener('blur', () => {
      fecha.type = 'text';
    });
  }

  if (hora) {
    hora.addEventListener('focus', () => {
      hora.type = 'time';
    });
    hora.addEventListener('blur', () => {
      hora.type = 'text';
    });
  }
}

/* -------------------------------------------------------------------------- */
/* 6. Envío del formulario vía mailto (reemplaza fetch a mail.php)            */
/* -------------------------------------------------------------------------- */

function initContactForm(): void {
  const modal = document.getElementById('contactModal');
  const form = document.getElementById('mainForm');
  if (!modal || !(form instanceof HTMLFormElement)) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const select = form.querySelector<HTMLSelectElement>('select[name="servicio"]');
    const serviceLabel = select?.selectedOptions[0]?.textContent ?? '';
    const mailtoUrl = buildMailtoUrl(requestFromFormData(data, serviceLabel));
    window.location.href = mailtoUrl;
    alert(MAILTO_ALERT_MESSAGE);
    modal.classList.remove('active');
    form.reset();
  });
}

/* -------------------------------------------------------------------------- */

function init(): void {
  initRevealAndCounters();
  initActiveNav();
  initModal();
  initDateAndTimeFields();
  initContactForm();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
