import { PGlite } from '@electric-sql/pglite';
import { resolverDestino } from '../lib/store/destino.ts';
import { tomarBloqueo, soltarBloqueo } from '../lib/store/bloqueo.ts';
import { crearDbPglite } from '../lib/store/pglite.ts';
import { migrar } from '../lib/store/migrar.ts';
import { registrarHallazgosSchema } from '../lib/actions/contrato.ts';
import { proponer } from '../lib/estratega/proponer.ts';
import { registrarHallazgos } from '../lib/actions/index.ts';

async function main() {
  const args = process.argv.slice(2);
  if (args.length && (args.length !== 2 || args[0] !== '--destino')) {
    throw new Error('destino');
  }
  const destino = resolverDestino({ real: true, dir: args[1] });
  const lock = destino === resolverDestino({ real: true }) ? destino + '.lock' : undefined;
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const part of process.stdin) {
    const b = Buffer.from(part);
    size += b.length;
    if (size > 1024 * 1024) {
      throw new Error('entrada');
    }
    chunks.push(b);
  }
  let raw: unknown;
  try {
    raw = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new Error('entrada');
  }
  const parsed = registrarHallazgosSchema.safeParse(raw);
  if (!parsed.success) {
    console.error(parsed.error.issues.map((i) => i.path.join('.') || 'entrada').join('\n'));
    process.exitCode = 1;
    return;
  }
  if (lock) {
    tomarBloqueo(lock);
  }
  let pg: PGlite | undefined;
  try {
    pg = new PGlite(destino);
  } catch (e) {
    if (lock) {
      soltarBloqueo(lock);
    }
    throw e;
  }
  const db = crearDbPglite(pg);
  try {
    const existe = await db.query<{ exists: boolean }>(
      `
      SELECT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND
      table_name='panel_meta') AS exists
    `,
    );
    if (
      existe.rows[0].exists &&
      (await db.query("SELECT valor FROM panel_meta WHERE clave='datos' AND valor='ejemplo'"))
        .rows.length
    ) {
      throw new Error('datos');
    }
    await migrar(db);
    await registrarHallazgos(db, parsed.data, 'reales');
    const estrategia = await proponer(db);
    const estados = await db.query<{ nombre_norm: string; estado: string }>(
      'SELECT nombre_norm,estado FROM suscripciones ORDER BY nombre_norm',
    );
    console.log(
      JSON.stringify({
        suscripciones: parsed.data.suscripciones.length,
        eventos_pago: parsed.data.eventos_pago.length,
        habitos: parsed.data.habitos.length,
        descartes: parsed.data.descartes.length,
        estados: estados.rows.map((x) => `${x.nombre_norm}→${x.estado}`),
        cobertura: parsed.data.cobertura ?? null,
        ...estrategia,
      }),
    );
  } finally {
    try {
      await pg.close();
    } finally {
      if (lock) {
        soltarBloqueo(lock);
      }
    }
  }
}
main().catch((e) => {
  console.error(
    ['destino', 'entrada', 'datos', 'eventos_pago.nombre_norm', 'en_uso'].includes(e.message)
      ? e.message
      : 'entrada',
  );
  process.exitCode = 1;
});
