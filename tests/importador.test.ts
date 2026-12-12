import { test, expect } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { spawnSync } from 'node:child_process';
import { readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
const destino = path.resolve(`.data/verificacion-importador-${Date.now()}-${process.pid}`);
const valido = {
  suscripciones: [
    { nombre_norm: 'ficticio', evidencia: [{ id: 'secreto_ficticio', fecha: '2026-01-01' }] },
  ],
  eventos_pago: [{ nombre_norm: 'ficticio', tipo: 'cargo', fecha: '2026-01-01', monto: 123 }],
  habitos: [],
  descartes: [],
};
function ejecutar(input: string) {
  return spawnSync(process.execPath, ['scripts/importar-privado.ts', '--destino', destino], {
    input,
    encoding: 'utf8',
    timeout: 30000,
  });
}
test('importación privada validada, repetible y sin filtraciones', async () => {
  try {
    const primero = ejecutar(JSON.stringify(valido));
    expect(primero.status, primero.stderr).toBe(0);
    expect(primero.stdout).not.toContain('secreto_ficticio');
    expect(primero.stdout).not.toContain('123');
    const segundo = ejecutar(JSON.stringify(valido));
    expect(segundo.status).toBe(0);
    expect(
      JSON.parse(segundo.stdout).propuestas.every((x: { nueva: boolean }) => !x.nueva),
    ).toBe(true);
    expect(segundo.stdout).not.toMatch(/[0-9a-f]{8}-[0-9a-f-]{27,}|motivo|123/i);
    for (const malo of [
      '{',
      JSON.stringify({ ...valido, asunto: 'x' }),
      JSON.stringify({
        ...valido,
        suscripciones: [
          { nombre_norm: 'ficticio', evidencia: [{ mensaje_id: 'x', fecha: '2026-01-01' }] },
        ],
      }),
    ]) {
      expect(ejecutar(malo).status).not.toBe(0);
    }
    const pg = new PGlite(destino);
    try {
      const r = await pg.query<{ subs: string; eventos: string }>(
        `
      SELECT (SELECT count(*) FROM suscripciones)::text AS subs,(SELECT count(*) FROM
      eventos_pago)::text AS eventos
    `,
      );
      expect(r.rows[0]).toEqual({ subs: '1', eventos: '1' });
      const acciones = await pg.query<{ estado: string }>('SELECT estado FROM acciones');
      expect(acciones.rows.length).toBe(1);
      expect(acciones.rows.every((a) => a.estado === 'pendiente')).toBe(true);
    } finally {
      await pg.close();
    }
    const codigo = readFileSync('scripts/importar-privado.ts', 'utf8');
    expect(codigo).not.toMatch(/fetch|http/i);
  } finally {
    if (
      path.dirname(destino) !== path.resolve('.data') ||
      !path.basename(destino).startsWith('verificacion-importador-')
    ) {
      throw Error('destino');
    }
    rmSync(destino, { recursive: true, force: true });
  }
}, 120000);

test('rechaza destinos ajenos al \u00e1mbito real', () => {
  for (const dir of ['.data/demo', '.data/PRIVADO/x']) {
    const r = spawnSync(process.execPath, ['scripts/importar-privado.ts', '--destino', dir], {
      input: '{}',
      encoding: 'utf8',
    });
    expect(r.status).not.toBe(0);
    expect(r.stderr.trim().split(/\r?\n/).at(-1)).toBe('destino');
  }
});
