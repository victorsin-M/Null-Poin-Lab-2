import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
const globalToken = globalThis as typeof globalThis & { __uiSecret?: string };
function secreto() {
  const s = process.env.PANEL_UI_SECRET;
  if (s && Buffer.byteLength(s) >= 32) {
    return s;
  }
  if (process.env.NODE_ENV === 'production' && process.env.PANEL_DATOS_REALES !== '1') {
    throw new Error('PANEL_UI_SECRET debe contener al menos 32 bytes');
  }
  return (globalToken.__uiSecret ??= randomBytes(32).toString('hex'));
}
export function emitirToken(ahora = Date.now()) {
  const payload = Buffer.from(JSON.stringify({ exp: ahora + 15 * 60 * 1000 })).toString(
    'base64url',
  );
  return payload + '.' + createHmac('sha256', secreto()).update(payload).digest('base64url');
}
export function validarToken(token: string | null, ahora = Date.now()) {
  try {
    if (!token) {
      return false;
    }
    const partes = token.split('.');
    if (partes.length !== 2) {
      return false;
    }
    const firma = createHmac('sha256', secreto()).update(partes[0]).digest();
    const recibida = Buffer.from(partes[1], 'base64url');
    if (firma.length !== recibida.length || !timingSafeEqual(firma, recibida)) {
      return false;
    }
    const p = JSON.parse(Buffer.from(partes[0], 'base64url').toString('utf8'));
    return Number.isFinite(p.exp) && p.exp > ahora && p.exp <= ahora + 15 * 60 * 1000;
  } catch {
    return false;
  }
}
export function mismoOrigen(req: Request) {
  try {
    const origin = req.headers.get('origin');
    if (!origin) {
      return false;
    }
    const url = new URL(req.url);
    const host = req.headers.get('host');
    return new URL(origin).origin === (host ? `${url.protocol}//${host}` : url.origin);
  } catch {
    return false;
  }
}
export function autorizado(req: Request) {
  return mismoOrigen(req) && validarToken(req.headers.get('x-token-ui'));
}

export function origenPermitido(req: Request) {
  if (req.headers.has('origin')) {
    return mismoOrigen(req);
  }
  return !['cross-site', 'same-site'].includes(
    req.headers.get('sec-fetch-site')?.toLowerCase() ?? '',
  );
}
