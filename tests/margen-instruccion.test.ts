import { afterAll, describe, expect, it } from 'vitest';
import { crearHost } from '../scripts/host-deska-simulado.mjs';
import { instruccion } from '../deska/margen/instruccion.js';

const FRASE = 'Usa únicamente las búsquedas de la lista blanca de docs/formatos-de-correo.md';
const TERMINOS_LIBRES = /t[ée]rminos|recibos|renovaciones|\bpagos\b|busca hasta/i;

// DOM mínimo para montar deska/margen/app.js sin navegador.
class Nodo {
  children: Nodo[] = []; textContent = ''; className = ''; id = ''; value = ''; hidden = false;
  [campo: string]: unknown;
  constructor(public tagName: string) {}
  append(...hijos: Nodo[]) { this.children.push(...hijos); }
  replaceChildren(...hijos: Nodo[]) { this.children = hijos; }
  addEventListener() {}
  closest() { return null; }
  reset() {}
}
const buscar = (n: Nodo, id: string): Nodo | undefined => n.id === id ? n : n.children.map(h => buscar(h, id)).find(Boolean);
const globales = globalThis as Record<string, unknown>;
const previos = { window: globales.window, document: globales.document };
afterAll(() => Object.assign(globalThis, previos));

describe('instrucción de auditoría del panel nativo', () => {
  it('usa solo la lista blanca y no deja términos libres', () => {
    expect(instruccion).toContain(FRASE);
    expect(instruccion).not.toMatch(TERMINOS_LIBRES);
  });
  it('compone el textarea final con la frase exacta y sin términos libres', async () => {
    const raiz = new Nodo('main');
    raiz.id = 'app';
    const host = crearHost({ place: 'panel' });
    host.visible = false;
    globales.document = { getElementById: (id: string) => id === 'app' ? raiz : null, createElement: (tag: string) => new Nodo(tag), activeElement: null };
    globales.window = { deska: host };
    await import('../deska/margen/app.js');
    const area = buscar(raiz, 'instruccion-auditoria');
    expect(area?.tagName).toBe('textarea');
    expect(area?.readOnly).toBe(true);
    const texto = area!.value;
    expect(texto.startsWith(instruccion + '\n')).toBe(true);
    expect(texto.split(FRASE)).toHaveLength(2);
    expect(texto).not.toMatch(TERMINOS_LIBRES);
    expect(texto).toContain('Aplica las reglas de extracción y descarte de docs/formatos-de-correo.md.');
  });
});
