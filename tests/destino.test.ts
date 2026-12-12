import { test, expect } from 'vitest';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { resolverDestino } from '../lib/store/destino';
import { tomarBloqueo, soltarBloqueo } from '../lib/store/bloqueo';

test('destinos y bloqueo a\u00edslan las bases', async () => {
  const raiz = mkdtempSync(path.join(tmpdir(), 'destino-'));
  const datos = path.join(raiz, '.data');
  mkdirSync(datos);
  const resolver = (real: boolean, dir?: string) => resolverDestino({ real, dir, raiz });
  const lock = path.join(datos, 'verificacion-bloqueo-test');
  try {
    expect(resolver(true)).toBe(path.join(datos, 'privado'));
    expect(resolver(true, '.data/verificacion-x')).toBe(path.join(datos, 'verificacion-x'));
    for (const dir of [
      '.data/demo',
      'memory://',
      '.data/verificacion-x/../demo',
      'otra/verificacion-x',
    ]) {
      expect(() => resolver(true, dir)).toThrow('destino');
    }
    expect(resolver(false)).toBe(path.join(datos, 'demo'));
    expect(resolver(false, 'memory://')).toBe('memory://');
    for (const dir of ['.data/privado', '.data/PRIVADO', '.data/privado/sub']) {
      expect(() => resolver(false, dir)).toThrow('destino');
    }
    tomarBloqueo(lock);
    expect(() => tomarBloqueo(lock)).not.toThrow();
    soltarBloqueo(lock);
    const hijo = spawn(process.execPath, ['-e', 'setTimeout(()=>{},30000)']);
    await new Promise<void>((resolve) => hijo.once('spawn', resolve));
    writeFileSync(lock, String(hijo.pid));
    expect(() => tomarBloqueo(lock)).toThrow('en_uso');
    const terminado = new Promise<void>((resolve) => hijo.once('exit', () => resolve()));
    hijo.kill();
    await terminado;
    tomarBloqueo(lock);
    expect(readFileSync(lock, 'utf8')).toBe(String(process.pid));
    soltarBloqueo(lock);
  } finally {
    rmSync(raiz, { recursive: true, force: true });
  }
});
