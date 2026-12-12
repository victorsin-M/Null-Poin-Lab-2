import { afterAll, beforeAll, describe, expect, it, vi, type MockInstance } from 'vitest';
import { crearHost } from '../scripts/host-deska-simulado.mjs';
import { arrancar } from '../deska/margen/puente.js';
import { decidir } from '../deska/margen/nucleo.js';
import { validarPerfil } from '../deska/margen/plan.js';

const hallazgos = {
  suscripciones: [{ nombre_norm: 'spotify', plan: 'Premium', monto: 199, moneda: 'MXN', frecuencia: 'mensual', origen_frecuencia: 'declarada', confianza: 0.6 }],
  eventos_pago: [{ nombre_norm: 'spotify', tipo: 'cargo', fecha: '2026-11-02', monto: 199, moneda: 'MXN' }],
  habitos: [{ comercio_norm: 'uber', categoria: 'transporte', n_eventos: 8, total_ventana: 1600, ventana_dias: 56 }],
  descartes: [{ comercio_norm: 'boletin', motivo_codigo: 'marketing', n_correos: 3 }],
  cobertura: { unidad: 'mensajes', revisados: 40, ventana_dias: 395, descartados: 3, sin_clasificar: 0 },
};
// Hallazgo con texto único que debe seguir en obtener_panorama tras guardar A y B.
const marcador = { comercio_norm: 'marcador-unico-perfil-mcp', categoria: 'prueba', n_eventos: 2, total_ventana: 70, ventana_dias: 14 };
const perfilA = validarPerfil({ nombre: 'Viaje privado A', total: '20000', ahorrado: '1500', limite: '2027-06', presupuesto: '18000', fijos: '9000' });
const perfilB = validarPerfil({ nombre: 'Fondo privado B', total: '50000.50', ahorrado: '0', limite: '2028-01', presupuesto: '25000', fijos: '12000' });
const secretos = /Viaje privado A|Fondo privado B|20000|50000\.50|18000|25000|2027-06|2028-01/;

type Corrida = { llamadas: { accion: string; salida: any }[]; panoramas: unknown[]; estado: unknown; claves: string[] };
let azar: MockInstance;
let semilla = 0;
beforeAll(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-01T12:00:00Z'));
  azar = vi.spyOn(globalThis.crypto, 'getRandomValues').mockImplementation(((arr: Uint8Array) => {
    const bytes = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength);
    for (let i = 0; i < bytes.length; i++) bytes[i] = (semilla * 31 + i * 7) & 255;
    semilla++;
    return arr;
  }) as typeof crypto.getRandomValues);
});
afterAll(() => { azar.mockRestore(); vi.useRealTimers(); });

// Ejecuta la misma secuencia MCP; `perfiles` guarda un perfil privado antes del paso indicado.
async function correr(perfiles = new Map<number, unknown>(), referencia?: Corrida): Promise<Corrida> {
  semilla = 0;
  const storage = new Map();
  const host = crearHost({ place: 'panel', storage });
  const puente = arrancar(host);
  await puente.listo;
  const llamadas: Corrida['llamadas'] = [], panoramas: unknown[] = [];
  const mcp = async (accion: string, input: object) => {
    const paso = llamadas.length;
    if (perfiles.has(paso)) {
      await puente.guardarPerfil(perfiles.get(paso));
      expect(await puente.leerPerfil()).toEqual(perfiles.get(paso));
      const tras = await host.llamar('obtener_panorama', {});
      expect(tras).toEqual(referencia!.panoramas[paso]);
      expect(JSON.stringify(tras)).not.toMatch(secretos);
    }
    panoramas.push(await host.llamar('obtener_panorama', {}));
    const salida = await host.llamar(accion, input);
    llamadas.push({ accion, salida });
    return salida;
  };
  await mcp('obtener_panorama', {});
  await mcp('registrar_hallazgos', hallazgos);
  await mcp('registrar_hallazgos', { ...hallazgos, eventos_pago: [{ nombre_norm: 'otro', tipo: 'cargo', fecha: '2026-11-03' }] });
  const p = await mcp('obtener_panorama', {});
  await mcp('fijar_presupuesto', { periodo: 'mensual', monto_total: 5000 });
  const propuesta = { tipo: 'bajar_plan', objetivo_id: p.suscripciones[0].id, motivo_corto: 'Existe un plan más barato', ahorro_anual_estimado: 600 };
  await mcp('proponer_accion', propuesta);
  await mcp('proponer_accion', propuesta);
  await mcp('proponer_accion', { ...propuesta, objetivo_id: '00000000-0000-4000-8000-000000000000' });
  const q = await mcp('obtener_panorama', {});
  const accion_id = q.acciones[0].id;
  await mcp('reportar_resultado', { accion_id, estado: 'ejecutada' });
  expect(await puente.operarUI((e: unknown) => decidir(e, accion_id, 'aprobar'))).toMatchObject({ ok: true });
  await mcp('reportar_resultado', { accion_id, estado: 'ejecutada' });
  await mcp('obtener_panorama', {});
  return { llamadas, panoramas, estado: storage.get('estado'), claves: [...storage.keys()].sort() };
}

describe('perfil privado aislado de las salidas MCP', () => {
  it('obtener_panorama no cambia al guardar el perfil A y luego el B', async () => {
    const storage = new Map();
    const host = crearHost({ place: 'panel', storage });
    const puente = arrancar(host);
    await puente.listo;
    expect((await host.llamar('registrar_hallazgos', { ...hallazgos, habitos: [...hallazgos.habitos, marcador] })).ok).toBe(true);
    const antes = await host.llamar('obtener_panorama', {});
    const estado = structuredClone(storage.get('estado'));
    expect(antes.datos).toBe('reales');
    expect(antes.habitos).toContainEqual(expect.objectContaining(marcador));
    expect(antes.suscripciones).toHaveLength(1);
    for (const perfil of [perfilA, perfilB]) {
      await puente.guardarPerfil(perfil);
      expect(storage.get('perfil')).toEqual(perfil);
      const despues = await host.llamar('obtener_panorama', {});
      expect(despues.habitos).toContainEqual(expect.objectContaining(marcador));
      expect(despues).toEqual(antes);
      expect(JSON.stringify(despues)).not.toMatch(secretos);
      expect(storage.get('estado')).toEqual(estado);
    }
  });

  it('todas las salidas MCP coinciden en hosts equivalentes con y sin perfil', async () => {
    const base = await correr();
    expect(await correr()).toEqual(base);
    expect(base.llamadas.map(x => [x.accion, x.salida.ok ?? x.salida.datos, x.salida.error ?? null])).toEqual([
      ['obtener_panorama', 'sin_datos', null],
      ['registrar_hallazgos', true, null],
      ['registrar_hallazgos', false, 'not_found'],
      ['obtener_panorama', 'reales', null],
      ['fijar_presupuesto', true, null],
      ['proponer_accion', true, null],
      ['proponer_accion', false, 'conflict'],
      ['proponer_accion', false, 'not_found'],
      ['obtener_panorama', 'reales', null],
      ['reportar_resultado', false, 'conflict'],
      ['reportar_resultado', true, null],
      ['obtener_panorama', 'reales', null],
    ]);
    expect(base.claves).toEqual(['estado']);
    for (const perfiles of [new Map([[1, perfilA], [5, perfilB]]), new Map([[0, perfilA], [10, perfilB]])]) {
      const conPerfil = await correr(perfiles, base);
      expect(conPerfil.llamadas).toEqual(base.llamadas);
      expect(conPerfil.panoramas).toEqual(base.panoramas);
      expect(conPerfil.estado).toEqual(base.estado);
      expect(conPerfil.claves).toEqual(['estado', 'perfil']);
      expect(JSON.stringify(conPerfil.llamadas)).not.toMatch(secretos);
    }
  });
});
