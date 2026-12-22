/**
 * Construcción de la URL `mailto:` del formulario de contacto.
 *
 * Lógica pura (sin DOM ni navegación) para poder probarla unitariamente sin
 * disparar el protocolo externo del sistema operativo. `main.ts` la usa en el
 * submit real del formulario.
 */

export const CONTACT_EMAIL = 'contacto@ethos-clinical.com';
export const MAILTO_SUBJECT_PREFIX = 'Solicitud de información — ';
export const MAILTO_ALERT_MESSAGE = `Se abrirá tu cliente de correo para enviar la solicitud a ${CONTACT_EMAIL}.`;

export interface ContactRequest {
  readonly empresa: string;
  readonly representante: string;
  readonly correo: string;
  readonly telefono: string;
  /** Texto visible de la opción de servicio (p. ej. "Software Médico"); si viene vacío, el value. */
  readonly servicio: string;
  readonly fecha: string;
  readonly hora: string;
}

/**
 * Extrae la solicitud desde los valores crudos del formulario (`FormData`).
 * `serviceLabel` es el texto visible de la opción seleccionada del `<select name="servicio">`.
 */
export function requestFromFormData(data: FormData, serviceLabel: string | null | undefined): ContactRequest {
  const get = (key: string): string => String(data.get(key) ?? '').trim();
  const visible = String(serviceLabel ?? '').trim();
  const servicio = visible || get('servicio');
  return {
    empresa: get('empresa'),
    representante: get('nombre'),
    correo: get('email'),
    telefono: get('telefono'),
    servicio,
    fecha: get('fecha'),
    hora: get('hora'),
  };
}

/** URL `mailto:contacto@ethos-clinical.com?subject=...&body=...` con subject y body codificados. */
export function buildMailtoUrl(request: ContactRequest): string {
  const subject = `${MAILTO_SUBJECT_PREFIX}${request.servicio}`;
  const body = [
    `Empresa: ${request.empresa}`,
    `Representante: ${request.representante}`,
    `Correo: ${request.correo}`,
    `Teléfono: ${request.telefono}`,
    `Servicio: ${request.servicio}`,
    `Fecha sugerida: ${request.fecha}`,
    `Hora sugerida: ${request.hora}`,
  ].join('\n');
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
