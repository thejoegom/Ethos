#!/usr/bin/env node
/**
 * Test unitario de la construcción de la URL mailto (sin navegador, sin abrir el cliente de correo).
 * Importa directamente src/scripts/mailto.ts (Node >= 22.23 con type stripping nativo).
 *
 * Uso: npm run test:mailto
 */
import assert from 'node:assert/strict';
import { buildMailtoUrl, requestFromFormData, CONTACT_EMAIL, MAILTO_ALERT_MESSAGE, MAILTO_SUBJECT_PREFIX } from '../src/scripts/mailto.ts';

let checks = 0;
function eq(actual, expected, label) {
  checks++;
  assert.equal(actual, expected, label);
}

/* 1) Caso típico: formulario lleno con servicio "Software" (texto visible "Software Médico") */
const fd = new FormData();
fd.set('empresa', 'Hospital Demo');
fd.set('nombre', 'Ana Pérez');
fd.set('email', 'ana.perez@example.com');
fd.set('telefono', '55 1234 5678');
fd.set('servicio', 'Software');
fd.set('fecha', '2026-12-30');
fd.set('hora', '10:30');

const req = requestFromFormData(fd, 'Software Médico');
eq(req.servicio, 'Software Médico', 'usa el texto visible de la opción');
eq(req.empresa, 'Hospital Demo', 'empresa');
eq(req.representante, 'Ana Pérez', 'representante');
eq(req.correo, 'ana.perez@example.com', 'correo');
eq(req.telefono, '55 1234 5678', 'teléfono');
eq(req.fecha, '2026-12-30', 'fecha');
eq(req.hora, '10:30', 'hora');

const body = [
  'Empresa: Hospital Demo',
  'Representante: Ana Pérez',
  'Correo: ana.perez@example.com',
  'Teléfono: 55 1234 5678',
  'Servicio: Software Médico',
  'Fecha sugerida: 2026-12-30',
  'Hora sugerida: 10:30',
].join('\n');
const expectedUrl = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`${MAILTO_SUBJECT_PREFIX}Software Médico`)}&body=${encodeURIComponent(body)}`;
const url = buildMailtoUrl(req);
eq(url, expectedUrl, 'URL mailto exacta (subject/body codificados)');
eq(url.startsWith('mailto:contacto@ethos-clinical.com?subject='), true, 'prefijo mailto');

// Parseo inverso (lo mismo que valida el smoke)
const m = /^mailto:([^?]+)\?subject=([^&]*)&body=(.*)$/.exec(url);
assert.ok(m, 'estructura mailto:to?subject=&body=');
eq(m[1], 'contacto@ethos-clinical.com', 'destinatario');
eq(decodeURIComponent(m[2]), 'Solicitud de información — Software Médico', 'subject decodificado');
eq(decodeURIComponent(m[3]), body, 'body decodificado (7 líneas, con acentos y saltos \\n)');
checks += 4;

/* 2) Si el texto visible de la opción viene vacío, usa el value del select */
const fd2 = new FormData();
fd2.set('empresa', '  Clínica Norte  ');
fd2.set('nombre', 'José Núñez');
fd2.set('email', 'jose@example.com');
fd2.set('telefono', '+52 55 0000 0000');
fd2.set('servicio', 'Consultoria');
fd2.set('fecha', '2027-01-15');
fd2.set('hora', '09:00');
const req2 = requestFromFormData(fd2, '   ');
eq(req2.servicio, 'Consultoria', 'fallback al value si el texto visible está vacío');
eq(req2.empresa, 'Clínica Norte', 'trim de espacios');
const url2 = buildMailtoUrl(req2);
const m2 = /^mailto:([^?]+)\?subject=([^&]*)&body=(.*)$/.exec(url2);
eq(decodeURIComponent(m2[2]), 'Solicitud de información — Consultoria', 'subject con value fallback');
assert.ok(decodeURIComponent(m2[3]).includes('Representante: José Núñez'));
assert.ok(decodeURIComponent(m2[3]).includes('Empresa: Clínica Norte'));
checks += 2;

/* 3) Servicio con "/" y "&" se codifica correctamente en subject y body */
const url3 = buildMailtoUrl({ ...req, servicio: 'Consultoría / Soporte & Más' });
eq(url3.includes(' '), false, 'la URL no contiene espacios sin codificar');
eq(decodeURIComponent(/subject=([^&]*)/.exec(url3)[1]), 'Solicitud de información — Consultoría / Soporte & Más', 'subject con caracteres especiales');

/* 4) Mensaje de alert exacto */
eq(MAILTO_ALERT_MESSAGE, 'Se abrirá tu cliente de correo para enviar la solicitud a contacto@ethos-clinical.com.', 'alerta exacta');

console.log(`OK test-mailto — ${checks} asserts, 0 fallos.`);
console.log(`URL ejemplo: ${url.slice(0, 118)}…`);
