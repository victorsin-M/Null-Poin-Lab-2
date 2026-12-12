import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { obtenerDb } from './pglite';
import { migrar } from './migrar';
import type { Db } from './db';

const globalConexion = globalThis as typeof globalThis & { __panelServidor?: Promise<Db> };
export async function obtenerDbListo(): Promise<Db> {
 const tipo = process.env.PANEL_DB || 'pglite';
 if (tipo === 'pglite') { const db = obtenerDb(); await migrar(db); return db; }
 if (tipo !== 'postgres') throw new Error('db_invalida');
 if (process.env.PANEL_DATOS_REALES === '1') throw new Error('postgres_modo_real');
 if (!globalConexion.__panelServidor) globalConexion.__panelServidor = (async () => {
  const { crearServidor } = await import('./servidor');
  const servidor = crearServidor();
  try {
   const actual = await servidor.db.query<{ esquema: string }>('SELECT current_schema() AS esquema');
   if (actual.rows[0]?.esquema !== servidor.esquema) throw new Error('esquema_pendiente');
   const existe = await servidor.db.query<{ existe: string | null }>("SELECT to_regclass('migraciones')::text AS existe");
   if (!existe.rows[0]?.existe) throw new Error('esquema_pendiente');
   const aplicadas = await servidor.db.query<{ nombre: string }>('SELECT nombre FROM migraciones');
   const archivos = (await readdir(path.join(process.cwd(), 'supabase', 'migrations'))).filter(f => f.endsWith('.sql'));
   if (archivos.some(f => !aplicadas.rows.some(a => a.nombre === f))) throw new Error('esquema_pendiente');
   return servidor.db;
  } catch (e) { await servidor.pool.end(); throw e; }
 })().catch(e => { delete globalConexion.__panelServidor; throw e; });
 return globalConexion.__panelServidor;
}
