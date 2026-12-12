import { test, expect } from 'vitest';
import { emitirToken, validarToken, autorizado } from '../lib/ui/token';
import { crearDbMemoria } from '../lib/store/pglite';
import { migrar } from '../lib/store/migrar';
import { cargarEjemplo } from '../lib/simulacion/agentes';
import { obtenerPanorama } from '../lib/actions';
import { decidir } from '../lib/ui/controles';
test('token, origen y transiciones', async () => {
  const token = emitirToken();
  expect(validarToken(token)).toBe(true);
  expect(validarToken(token, Date.now() + 16 * 60 * 1000)).toBe(false);
  const req = (headers: Record<string, string>) =>
    new Request('http://localhost/api/ui/ejemplo', { method: 'POST', headers });
  expect(autorizado(req({ origin: 'http://localhost' }))).toBe(false);
  expect(autorizado(req({ origin: 'http://localhost', 'x-token-ui': 'incorrecto' }))).toBe(
    false,
  );
  expect(autorizado(req({ origin: 'http://otro', 'x-token-ui': token }))).toBe(false);
  expect(autorizado(req({ origin: 'http://localhost', 'x-token-ui': token }))).toBe(true);
  const { db, cerrar } = crearDbMemoria();
  try {
    await migrar(db);
    await cargarEjemplo(db);
    const a = (await obtenerPanorama(db, {})).acciones[0];
    expect((await decidir(db, String(a.id), 'aprobar')).estado).toBe('aprobada');
    expect((await decidir(db, String(a.id), 'deshacer')).estado).toBe('deshecha');
  } finally {
    await cerrar();
  }
}, 30000);
import { POST } from '../app/api/ui/ejemplo/route';
test('ruta UI responde 403 sin token o con token inválido y origen incorrecto', async () => {
  for (const headers of [
    { origin: 'http://localhost' },
    { origin: 'http://localhost', 'x-token-ui': 'incorrecto' },
    { origin: 'http://otro', 'x-token-ui': 'incorrecto' },
  ] as Record<string, string>[]) {
    const res = await POST(
      new Request('http://localhost/api/ui/ejemplo', { method: 'POST', headers }),
    );
    expect(res.status).toBe(403);
  }
});

import { vi } from 'vitest';
import { reiniciarEjemplo } from '../lib/simulacion/agentes';
import { origenPermitido } from '../lib/ui/token';
import { POST as panelPost } from '../app/api/panel/[accion]/route';

test('origen y modo real protegido', async () => {
  const request = (headers: Record<string, string>) =>
    new Request('http://localhost/api/panel/obtener_panorama', {
      method: 'POST',
      headers,
      body: '{}',
    });
  expect(origenPermitido(request({ 'sec-fetch-site': 'same-site' }))).toBe(false);
  expect(
    (
      await panelPost(request({ origin: 'http://otro' }), {
        params: Promise.resolve({ accion: 'obtener_panorama' }),
      })
    ).status,
  ).toBe(403);
  const { db, cerrar } = crearDbMemoria();
  try {
    await migrar(db);
    vi.stubEnv('PANEL_DATOS_REALES', '1');
    await expect(cargarEjemplo(db)).rejects.toThrow();
    await expect(reiniciarEjemplo(db)).rejects.toThrow();
    expect((await obtenerPanorama(db, {})).suscripciones).toHaveLength(0);
  } finally {
    vi.unstubAllEnvs();
    await cerrar();
  }
}, 30000);

import { cerrarDbGlobal } from '../lib/store/pglite';
import { POST as devPost } from '../app/api/dev/suscripciones/route';
import { DELETE as ejemploDelete } from '../app/api/ui/ejemplo/route';

test('panel sin cabeceras y protecci\u00f3n de rutas', async () => {
  vi.stubEnv('PGLITE_DIR', 'memory://');
  vi.stubEnv('PANEL_DATOS_REALES', '0');
  vi.stubEnv('HABILITAR_RUTA_PRUEBA', '0');
  try {
    const res = await panelPost(
      new Request('http://localhost/api/panel/obtener_panorama', {
        method: 'POST',
        body: '{}',
      }),
      { params: Promise.resolve({ accion: 'obtener_panorama' }) },
    );
    expect(res.status).toBe(200);
    expect((await res.json()).suscripciones).toBeInstanceOf(Array);
    expect(
      (
        await devPost(
          new Request('http://localhost', {
            method: 'POST',
            headers: { origin: 'http://otro' },
          }),
        )
      ).status,
    ).toBe(403);
    expect((await devPost(new Request('http://localhost', { method: 'POST' }))).status).toBe(
      404,
    );
    await cerrarDbGlobal();
    vi.stubEnv('PANEL_DATOS_REALES', '1');
    const headers = { origin: 'http://localhost', 'x-token-ui': emitirToken() };
    expect(
      (await POST(new Request('http://localhost', { method: 'POST', headers }))).status,
    ).toBe(409);
    expect(
      (await ejemploDelete(new Request('http://localhost', { method: 'DELETE', headers })))
        .status,
    ).toBe(409);
    expect(
      (globalThis as typeof globalThis & { __panelDb?: unknown }).__panelDb,
    ).toBeUndefined();
  } finally {
    await cerrarDbGlobal();
    vi.unstubAllEnvs();
  }
}, 30000);

import path from 'node:path';
import { rmSync } from 'node:fs';
import { POST as bootstrapPost } from '../app/api/ui/bootstrap/route';

test('base de ejemplo rechazada en real y escritura del adaptador', async () => {
  const root = path.resolve('.data');
  const dir = path.join(root, 'verificacion-ui-' + Date.now() + '-' + process.pid);
  const headers = { origin: 'http://localhost', 'x-token-ui': emitirToken() };
  const ui = () => new Request('http://localhost', { method: 'POST', headers });
  const panel = (accion: string, entrada: unknown) =>
    panelPost(
      new Request('http://localhost', { method: 'POST', body: JSON.stringify(entrada) }),
      { params: Promise.resolve({ accion }) },
    );
  const entrada = { suscripciones: [], eventos_pago: [], habitos: [], descartes: [] };
  vi.stubEnv('PGLITE_DIR', dir);
  vi.stubEnv('PANEL_DATOS_REALES', '0');
  try {
    expect(await (await bootstrapPost(ui())).json()).toMatchObject({ creado: true });
    await cerrarDbGlobal();
    vi.stubEnv('PANEL_DATOS_REALES', '1');
    expect((await bootstrapPost(ui())).status).toBe(409);
    expect(await (await panel('obtener_panorama', {})).json()).toMatchObject({ ok: false });
    expect(await (await panel('registrar_hallazgos', entrada)).json()).toMatchObject({
      ok: false,
    });
    await cerrarDbGlobal();
    vi.stubEnv('PANEL_DATOS_REALES', '0');
    expect(await (await panel('registrar_hallazgos', entrada)).json()).toMatchObject({
      ok: false,
    });
    const panorama = await (await panel('obtener_panorama', {})).json();
    expect(panorama.datos).toBe('ejemplo');
    expect(panorama.suscripciones).toHaveLength(4);
  } finally {
    await cerrarDbGlobal();
    vi.unstubAllEnvs();
    if (path.dirname(dir) !== root || !path.basename(dir).startsWith('verificacion-ui-')) {
      throw Error('destino');
    }
    rmSync(dir, { recursive: true, force: true });
  }
}, 60000);

import { guardarSuscripcion } from '../lib/store/suscripciones';
import { registrarHallazgos } from '../lib/actions';
import { ZodError } from 'zod';
test('monedas invalidas se rechazan', async () => {
  const { db, cerrar } = crearDbMemoria();
  try {
    await migrar(db);
    await expect(
      guardarSuscripcion(db, { nombre_norm: 'prueba', moneda: 'M$N' }),
    ).rejects.toBeInstanceOf(ZodError);
    await expect(
      registrarHallazgos(db, {
        suscripciones: [],
        habitos: [],
        descartes: [],
        eventos_pago: [
          { nombre_norm: 'prueba', tipo: 'cargo', fecha: '2026-01-01', moneda: 'mxn' },
        ],
      }),
    ).rejects.toBeInstanceOf(ZodError);
  } finally {
    await cerrar();
  }
}, 30000);
