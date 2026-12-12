import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const CODIGO = /\.(?:[cm]?js|ts|css|json)$/;
const ANTES_DE_REGEX = new Set('(,=:[!&|?{};+-*%<>~^'.split(''));
const PALABRAS = new Set(['return', 'typeof', 'case', 'in', 'of', 'delete', 'void', 'throw', 'new', 'else', 'do', 'yield', 'await']);

// Devuelve solo el texto entre comillas: sin comentarios, sin expresiones regulares y sin el código de ${}.
function textoEntreComillas(fuente: string): string[] {
  const textos: string[] = [], llaves: number[] = [];
  let i = 0, previo = '';
  const plantilla = () => {
    let texto = '';
    for (i++; i < fuente.length; i++) {
      const c = fuente[i];
      if (c === '\\') { texto += fuente.slice(i, i + 2); i++; continue; }
      if (c === '`') break;
      if (c === '$' && fuente[i + 1] === '{') { textos.push(texto); llaves.push(0); i += 2; previo = '('; return; }
      texto += c;
    }
    textos.push(texto); i++; previo = ')';
  };
  while (i < fuente.length) {
    const c = fuente[i], d = fuente[i + 1];
    if (/\s/.test(c)) { i++; continue; }
    if (c === '/' && d === '/') { while (i < fuente.length && fuente[i] !== '\n') i++; continue; }
    if (c === '/' && d === '*') { const fin = fuente.indexOf('*/', i + 2); i = fin < 0 ? fuente.length : fin + 2; continue; }
    if (c === '/' && (!previo || ANTES_DE_REGEX.has(previo))) {
      for (let clase = false, j = i + 1; j < fuente.length && fuente[j] !== '\n'; j++) {
        if (fuente[j] === '\\') j++;
        else if (fuente[j] === '[') clase = true;
        else if (fuente[j] === ']') clase = false;
        else if (fuente[j] === '/' && !clase) { i = j; break; }
      }
      i++; previo = ')'; continue;
    }
    if (c === "'" || c === '"') {
      let texto = '';
      for (i++; i < fuente.length && fuente[i] !== c && fuente[i] !== '\n'; i++) texto += fuente[i] === '\\' ? fuente[i] + fuente[++i] : fuente[i];
      textos.push(texto); i++; previo = ')'; continue;
    }
    if (c === '`') { plantilla(); continue; }
    if (llaves.length && c === '}' && llaves[llaves.length - 1] === 0) { llaves.pop(); plantilla(); continue; }
    if (llaves.length && (c === '{' || c === '}')) llaves[llaves.length - 1] += c === '{' ? 1 : -1;
    if (/[\w$]/.test(c)) { let j = i; while (j < fuente.length && /[\w$]/.test(fuente[j])) j++; previo = PALABRAS.has(fuente.slice(i, j)) ? '(' : 'a'; i = j; continue; }
    previo = c === ')' || c === ']' ? ')' : c; i++;
  }
  return textos;
}

const URL = /\b(?:https?|mailto):[^\s'"`<>)]*|\S*\?[\w%-]+=\S*/g;
function letrasConInterrogacion(archivo: string, fuente: string): string[] {
  const textos = CODIGO.test(archivo) ? textoEntreComillas(fuente) : [fuente.replace(/<!--[\s\S]*?-->/g, '')];
  return textos.flatMap(t => t.replace(URL, ' ').match(/\p{L}\?\p{L}/gu) ?? []);
}
function archivosDe(carpeta: string, recursivo: boolean): string[] {
  return readdirSync(carpeta, { withFileTypes: true }).flatMap(x => {
    const ruta = join(carpeta, x.name).replaceAll('\\', '/');
    if (x.isDirectory()) return recursivo && !['node_modules', 'dist'].includes(x.name) ? archivosDe(ruta, true) : [];
    return x.isFile() ? [ruta] : [];
  });
}

describe('texto entre comillas sin sustituciones', () => {
  it('distingue ternarios de palabras dañadas', () => {
    expect(letrasConInterrogacion('a.js', 'const v=a?b:c;const w=x?`ok ${y?z:w}`:"bien";')).toEqual([]);
    expect(letrasConInterrogacion('a.js', "const t='caf?s';")).toEqual(['f?s']);
    expect(letrasConInterrogacion('a.js', 'const t=`Hola ${n?a:b} caf?s`;')).toEqual(['f?s']);
    expect(letrasConInterrogacion('a.js', "// caf?s\n/* caf?s */ const r=/a?b'/u, u='https://x.mx/ruta?modo=demo';")).toEqual([]);
    expect(letrasConInterrogacion('a.md', 'Lista de caf?s')).toEqual(['f?s']);
    const demo = readFileSync('web-demo/src/main.js', 'utf8'), panel = readFileSync('deska/margen/app.js', 'utf8');
    expect(letrasConInterrogacion('web-demo/src/main.js', demo.replace('Dale dirección a tu dinero', 'Dale direcci?n a tu dinero'))).toEqual(['i?n']);
    expect(letrasConInterrogacion('deska/margen/app.js', panel.replace('instrucci\\u00f3n en el chat', 'instrucci?n en el chat'))).toEqual(['i?n']);
  });
  it('revisa web-demo y el panel nativo sin U+FFFD ni letras unidas por ?', () => {
    const archivos = [...archivosDe('web-demo', true), ...archivosDe('deska/margen', false)];
    expect(archivos).toEqual(expect.arrayContaining(['web-demo/src/main.js', 'web-demo/src/vendor/nucleo.js', 'web-demo/index.html', 'deska/margen/app.js', 'deska/margen/instruccion.js']));
    expect(archivos.some(f => /\/(?:node_modules|dist)\//.test(f))).toBe(false);
    for (const archivo of archivos) {
      const fuente = new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(archivo));
      expect(fuente.includes('�'), archivo).toBe(false);
      expect(letrasConInterrogacion(archivo, fuente), archivo).toEqual([]);
    }
  });
});

describe('codificación y configuración', () => {
  it('mantiene UTF-8 limpio en fuentes propias y esta prueba', () => {
    const files = readdirSync('web-demo/src', { withFileTypes: true }).filter(x => x.isFile()).map(x => join('web-demo/src', x.name)).filter(x => !x.endsWith('panel.css'));
    files.push('tests/codificacion.test.ts', 'web-demo/LEEME.md');
    for (const file of files) {
      const bytes = readFileSync(file);
      expect(bytes.subarray(0, 3).equals(Buffer.from([0xef, 0xbb, 0xbf])), file).toBe(false);
      expect(new TextDecoder('utf-8', { fatal: true }).decode(bytes), file).not.toMatch(/\u00c3|\u00c2|\u00e2\u20ac|\u00e2\u02c6/);
    }
  });
  it('conserva JSON y la política CSP', () => {
    for (const file of ['web-demo/package.json', 'web-demo/vercel.json']) {
      const bytes = readFileSync(file);
      expect(bytes.subarray(0, 3).equals(Buffer.from([0xef, 0xbb, 0xbf]))).toBe(false);
      expect(() => JSON.parse(bytes.toString('utf8'))).not.toThrow();
    }
    const config = JSON.parse(readFileSync('web-demo/vercel.json', 'utf8'));
    expect(config.headers[0].headers.find((h: {key: string}) => h.key === 'Content-Security-Policy').value).toBe("default-src 'self'; connect-src 'none'; frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'");
  });
});
