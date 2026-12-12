import { afterAll, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import { crearHost, validarManifiesto } from '../scripts/host-deska-simulado.mjs';
import { arrancar } from '../deska/margen/puente.js';
import { aplicarAccion, cargarEjemplo, decidir, estadoVacio } from '../deska/margen/nucleo.js';
import { aplicarAccionPanel, ejecutarGestor } from '../deska/margen/gestor.js';
import { instruccion, instruccionGestor, copiarInstruccion, ofrecerInstruccion } from '../deska/margen/instruccion.js';
import directorio from '../deska/margen/directorio.js';

const guia = (n: string) => directorio.find(x => x.nombre_norm === n)!.enlace_guia;
const hallazgos = {
  suscripciones: [
    { nombre_norm: 'spotify', monto: 199, moneda: 'MXN', frecuencia: 'mensual' },
    { nombre_norm: 'servicio-sin-guia', monto: 99, moneda: 'MXN', frecuencia: 'mensual' },
  ],
  eventos_pago: [
    { nombre_norm: 'spotify', tipo: 'cargo', fecha: '2026-11-02' },
    { nombre_norm: 'servicio-sin-guia', tipo: 'cargo', fecha: '2026-11-03' },
  ],
  habitos: [], descartes: [],
};

// Estado real con una propuesta por servicio y tipo: 'aprobada' o la decisión indicada.
async function preparar() {
  const storage = new Map();
  const host = crearHost({ place: 'connector', storage });
  const puente = arrancar(host);
  await puente.listo;
  expect((await host.llamar('registrar_hallazgos', hallazgos)).ok).toBe(true);
  let p = await host.llamar('obtener_panorama', {});
  const [spotify, sinGuia] = p.suscripciones;
  for (const [tipo, objetivo] of [['mantener', spotify], ['bajar_plan', spotify], ['cancelar', spotify], ['mantener', sinGuia]] as const)
    expect((await host.llamar('proponer_accion', { tipo, objetivo_id: objetivo.id, motivo_corto: 'Revisión', ahorro_anual_estimado: 0 })).ok).toBe(true);
  p = await host.llamar('obtener_panorama', {});
  const id = (tipo: string, objetivo: { id: string }) => p.acciones.find((a: any) => a.tipo === tipo && a.objetivo_id === objetivo.id).id;
  const ids = { aprobada: id('mantener', spotify), pendiente: id('bajar_plan', spotify), rechazada: id('cancelar', spotify), sinGuia: id('mantener', sinGuia) };
  for (const [accion, decision] of [[ids.aprobada, 'aprobar'], [ids.rechazada, 'rechazar'], [ids.sinGuia, 'aprobar']])
    expect(await puente.operarUI((e: any) => decidir(e, accion, decision))).toMatchObject({ ok: true });
  return { host, puente, storage, ids };
}

describe('Gestor real por MCP', () => {
  it('criterio 1: tras aprobar en la UI, listo_para_confirmar sin enlace añade la guía del directorio', async () => {
    const { host, ids } = await preparar();
    expect(await host.llamar('reportar_resultado', { accion_id: ids.aprobada, estado: 'listo_para_confirmar' })).toMatchObject({ ok: true });
    const p = await host.llamar('obtener_panorama', {});
    const a = p.acciones.find((x: any) => x.id === ids.aprobada);
    expect(a).toMatchObject({ estado: 'listo_para_confirmar', enlace_guia: guia('spotify') });
    expect(p.registro[0].agente).toBe('gestor');
    expect(p.registro[0].mensaje_corto).not.toContain('[simulado]');
  });

  it('acepta el enlace exacto del directorio y ejecutada o fallida sin enlace', async () => {
    const { host, ids } = await preparar();
    expect(await host.llamar('reportar_resultado', { accion_id: ids.aprobada, estado: 'listo_para_confirmar', enlace_guia: guia('spotify') })).toMatchObject({ ok: true });
    expect(await host.llamar('reportar_resultado', { accion_id: ids.sinGuia, estado: 'fallida' })).toMatchObject({ ok: true });
  });

  it('criterio 2: conflict, invalid y not_found no cambian el estado', async () => {
    const { host, storage, ids } = await preparar();
    const casos: [object, string][] = [
      [{ accion_id: ids.pendiente, estado: 'listo_para_confirmar' }, 'conflict'],
      [{ accion_id: ids.rechazada, estado: 'listo_para_confirmar' }, 'conflict'],
      [{ accion_id: ids.aprobada, estado: 'listo_para_confirmar', enlace_guia: 'https://example.com/cuenta' }, 'invalid'],
      [{ accion_id: ids.aprobada, estado: 'listo_para_confirmar', enlace_guia: guia('netflix') }, 'invalid'],
      [{ accion_id: ids.aprobada, estado: 'ejecutada', enlace_guia: guia('netflix') }, 'invalid'],
      [{ accion_id: ids.sinGuia, estado: 'listo_para_confirmar' }, 'not_found'],
      [{ accion_id: ids.sinGuia, estado: 'listo_para_confirmar', enlace_guia: guia('spotify') }, 'not_found'],
      [{ accion_id: '00000000-0000-4000-8000-000000000000', estado: 'listo_para_confirmar' }, 'not_found'],
    ];
    for (const [input, error] of casos) {
      const antes = structuredClone(storage.get('estado'));
      expect(await host.llamar('reportar_resultado', input)).toEqual({ ok: false, error });
      expect(storage.get('estado')).toEqual(antes);
    }
    const p = await host.llamar('obtener_panorama', {});
    expect(p.acciones.find((x: any) => x.id === ids.sinGuia).estado).toBe('aprobada');
  });

  it('criterio 3: el ejemplo rechaza el MCP y solo ahí funciona el Gestor simulado', async () => {
    const ejemplo = cargarEjemplo(estadoVacio()).estado;
    const spotify = ejemplo.suscripciones.find((s: any) => s.nombre_norm === 'spotify').id;
    const accion = ejemplo.acciones.find((a: any) => a.objetivo_id === spotify).id;
    const aprobado = decidir(ejemplo, accion, 'aprobar').estado;
    const storage = new Map([['estado', aprobado]]);
    const host = crearHost({ place: 'connector', storage });
    await arrancar(host).listo;
    expect(await host.llamar('reportar_resultado', { accion_id: accion, estado: 'listo_para_confirmar' })).toEqual({ ok: false, error: 'conflict' });
    expect(storage.get('estado')).toEqual(aprobado);
    const r = ejecutarGestor(aprobado, accion);
    expect(r.respuesta.ok).toBe(true);
    expect(r.estado.acciones.find((a: any) => a.id === accion)).toMatchObject({ estado: 'listo_para_confirmar', enlace_guia: guia('spotify') });
    const gestor = r.estado.registro.filter((x: any) => x.agente === 'gestor');
    expect(gestor).toHaveLength(1);
    expect(gestor[0].mensaje_corto).toContain('[simulado]');
    const { storage: reales, ids } = await preparar();
    const real = reales.get('estado');
    expect(ejecutarGestor(real, ids.aprobada)).toEqual({ estado: real, respuesta: { ok: false, error: 'conflict' } });
    expect(aplicarAccionPanel(aprobado, 'reportar_resultado', { accion_id: accion, estado: 'listo_para_confirmar' }).respuesta.error).toBe('conflict');
    expect(aplicarAccion(aprobado, 'reportar_resultado', { accion_id: accion, estado: 'listo_para_confirmar' }).respuesta.error).toBe('conflict');
  });
});

describe('instrucciones copiables y ofrecibles', () => {
  const area = () => ({ value: 'texto de prueba', focus: vi.fn(), select: vi.fn() });

  it('la instrucción del Gestor solo reporta y no aprueba, cancela ni navega', () => {
    expect(instruccionGestor.length).toBeLessThanOrEqual(8000);
    expect(instruccionGestor).toMatch(/^Gestiona mis aprobaciones\./);
    for (const frase of ['obtener_panorama', 'reportar_resultado', 'listo_para_confirmar', 'sin enlace_guia', 'not_found', 'deja la acción aprobada', 'datos de ejemplo, detente', 'No apruebes', 'Nunca canceles', 'no navegues'])
      expect(instruccionGestor).toContain(frase);
    expect(instruccionGestor).not.toMatch(/registrar_hallazgos|proponer_accion|fijar_presupuesto|Gmail en lectura/);
  });

  it('criterio 5: copia con clipboard.write y, si falla o falta, selecciona y pide Ctrl+C', async () => {
    const ok = crearHost({ portapapeles: 'ok' }), a = area();
    expect(await copiarInstruccion(ok, a)).toMatchObject({ ok: true });
    expect(ok.copias).toEqual(['texto de prueba']);
    expect(a.select).not.toHaveBeenCalled();
    for (const modo of ['rechazo', 'ausente'] as const) {
      const h = crearHost({ portapapeles: modo }), b = area();
      const r = await copiarInstruccion(h, b);
      expect(r.ok).toBe(false);
      expect(r.aviso).toContain('Ctrl+C');
      expect(b.focus).toHaveBeenCalled();
      expect(b.select).toHaveBeenCalled();
      expect(h.copias).toEqual([]);
    }
  });

  it('criterio 5: ofrece con agent.offer y pide copiar si responde false o falla', async () => {
    const si = crearHost({ oferta: true });
    expect(await ofrecerInstruccion(si, area())).toMatchObject({ ok: true, aviso: expect.stringContaining('Send to task') });
    expect(si.ofertas).toEqual(['texto de prueba']);
    for (const oferta of [false, 'rechazo'] as const) {
      const r = await ofrecerInstruccion(crearHost({ oferta }), area());
      expect(r.ok).toBe(false);
      expect(r.aviso).toContain('Copiar');
    }
    const largo = await ofrecerInstruccion(crearHost(), { value: 'x'.repeat(8001) });
    expect(largo.ok).toBe(false);
  });

  it('criterio 6: el manifiesto pide agent y clipboard-write y rechaza open-url, account y network', () => {
    const m = JSON.parse(fs.readFileSync('deska/margen/panel.json', 'utf8'));
    expect(m.permissions).toEqual(['agent', 'clipboard-write']);
    expect(validarManifiesto(m, 'deska/margen')).toBe(true);
    expect(m.agent.actions.find((a: any) => a.name === 'reportar_resultado').description).toContain('listo_para_confirmar');
    for (const mutar of [(x: any) => x.permissions.push('open-url'), (x: any) => x.permissions.push('account'), (x: any) => x.permissions.push('network'), (x: any) => { x.network = []; }, (x: any) => { x.permissions = ['agent']; }]) {
      const x = structuredClone(m);
      mutar(x);
      expect(() => validarManifiesto(x, 'deska/margen')).toThrow();
    }
  });
});

// DOM mínimo para montar deska/margen/app.js y pulsar botones.
class Nodo {
  children: Nodo[] = []; textContent = ''; className = ''; id = ''; value = ''; hidden = false; readOnly = false;
  oyentes: Record<string, (() => unknown)[]> = {};
  [campo: string]: unknown;
  constructor(public tagName: string) {}
  append(...hijos: Nodo[]) { this.children.push(...hijos); }
  replaceChildren(...hijos: Nodo[]) { this.children = hijos; }
  addEventListener(tipo: string, fn: () => unknown) { (this.oyentes[tipo] ||= []).push(fn); }
  setAttribute(k: string, v: string) { this[k] = v; }
  closest() { return null; }
  reset() {}
  focus() { (globalThis as any).document.activeElement = this; }
  select() { this.seleccionado = true; }
}
const buscar = (n: Nodo, f: (x: Nodo) => boolean): Nodo[] => [...(f(n) ? [n] : []), ...n.children.flatMap(h => buscar(h, f))];
const porId = (n: Nodo, id: string) => buscar(n, x => x.id === id)[0];
const globales = globalThis as Record<string, unknown>;
const previos = { window: globales.window, document: globales.document };
afterAll(() => Object.assign(globalThis, previos));

async function montar(storage: Map<string, unknown>, opciones: object = {}) {
  vi.resetModules();
  const raiz = new Nodo('main');
  raiz.id = 'app';
  const host = crearHost({ place: 'panel', storage, ...opciones });
  host.visible = false;
  globales.document = { getElementById: (id: string) => id === 'app' ? raiz : null, createElement: (tag: string) => new Nodo(tag), activeElement: null };
  globales.window = { deska: host };
  await import('../deska/margen/app.js');
  return { raiz, host };
}
const pulsar = async (b: Nodo) => { for (const fn of b.oyentes.click) await fn(); };

describe('interfaz del panel', () => {
  it('criterio 4: dos textareas de solo lectura con Copiar y Ofrecer; el Gestor simulado solo con ejemplo', async () => {
    const ejemplo = cargarEjemplo(estadoVacio()).estado;
    const accion = ejemplo.acciones[0].id;
    const { raiz } = await montar(new Map([['estado', decidir(ejemplo, accion, 'aprobar').estado]]));
    for (const clave of ['auditoria', 'gestor']) {
      const t = porId(raiz, 'instruccion-' + clave);
      expect(t.tagName).toBe('textarea');
      expect(t.readOnly).toBe(true);
      expect(porId(raiz, 'copiar-' + clave)?.tagName).toBe('button');
      expect(porId(raiz, 'ofrecer-' + clave)?.tagName).toBe('button');
    }
    expect(porId(raiz, 'instruccion-auditoria').value.startsWith(instruccion + '\n')).toBe(true);
    expect(porId(raiz, 'instruccion-gestor').value).toBe(instruccionGestor);
    expect(porId(raiz, 'gestor-simulado-' + accion)?.tagName).toBe('button');

    const { storage, ids } = await preparar();
    const real = await montar(storage);
    expect(porId(real.raiz, 'instruccion-gestor')?.readOnly).toBe(true);
    expect(buscar(real.raiz, x => x.id.startsWith('gestor-simulado-'))).toEqual([]);
    expect(buscar(real.raiz, x => x.textContent === 'Continuar con Gestor simulado')).toEqual([]);
    expect(buscar(real.raiz, x => x.textContent === 'Aprobar').length).toBeGreaterThan(0);
    expect(ids.aprobada).toBeTruthy();
  });

  it('criterio 4 y 5: copiar y ofrecer muestran un aviso sin repintar ni mover el foco', async () => {
    const { raiz, host } = await montar(new Map(), { oferta: false });
    const vista = porId(raiz, 'vista'), hijos = [...vista.children];
    const boton = porId(raiz, 'copiar-gestor');
    (globales.document as any).activeElement = boton;
    await pulsar(boton);
    expect(host.copias).toEqual([instruccionGestor]);
    expect(porId(raiz, 'aviso-gestor').textContent).toContain('copiada');
    expect(vista.children).toEqual(hijos);
    expect((globales.document as any).activeElement).toBe(boton);
    await pulsar(porId(raiz, 'ofrecer-auditoria'));
    expect(host.ofertas).toHaveLength(1);
    expect(porId(raiz, 'aviso-auditoria').textContent).toContain('Copiar');
    expect(vista.children).toEqual(hijos);

    const sin = await montar(new Map(), { portapapeles: 'ausente' });
    await pulsar(porId(sin.raiz, 'copiar-auditoria'));
    const area = porId(sin.raiz, 'instruccion-auditoria');
    expect(area.seleccionado).toBe(true);
    expect((globales.document as any).activeElement).toBe(area);
    expect(porId(sin.raiz, 'aviso-auditoria').textContent).toContain('Ctrl+C');
  });
});
