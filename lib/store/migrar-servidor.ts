import { migrar } from './migrar';
import type { Db } from './db';
import type { crearServidor } from './servidor';
export async function migrarServidor(servidor: ReturnType<typeof crearServidor>, confirmacion: string) {
 if (process.env.PANEL_DATOS_REALES === '1') throw new Error('postgres_modo_real');
 if (confirmacion !== servidor.esquema) throw new Error('confirmacion_invalida');
 await servidor.conCliente(async cliente => {
   await cliente.query('BEGIN');
   try {
    await cliente.query('SELECT pg_advisory_xact_lock(hashtext($1))', [servidor.esquema]);
    const existe = await cliente.query('SELECT 1 FROM pg_namespace WHERE nspname = $1', [servidor.esquema]);
    if (existe.rowCount) {
     const objetos = await cliente.query('SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname=$1 LIMIT 1', [servidor.esquema]);
     const marca = await cliente.query('SELECT to_regclass($1) AS tabla', [`${servidor.esquema}.migraciones`]);
     if (objetos.rowCount && !marca.rows[0].tabla) throw new Error('esquema_ocupado');
    }
    await cliente.query(`CREATE SCHEMA IF NOT EXISTS "${servidor.esquema}"`);
    await cliente.query(`REVOKE ALL ON SCHEMA "${servidor.esquema}" FROM PUBLIC`);
    await cliente.query(`SET LOCAL search_path TO "${servidor.esquema}"`);
    const actual = await cliente.query('SELECT current_schema() AS esquema');
    if (actual.rows[0].esquema !== servidor.esquema) throw new Error('esquema_invalido');
    const ejecutor = {
     async query<T>(sql: string, params?: unknown[]) { const r = await cliente.query(sql, params); return { rows: r.rows as T[] }; },
     async exec(sql: string) { await cliente.query(sql); },
    };
    const db: Db = { ...ejecutor, transaction: fn => fn(ejecutor) };
    await migrar(db);
    await cliente.query(`REVOKE ALL ON ALL TABLES IN SCHEMA "${servidor.esquema}" FROM PUBLIC`);
    await cliente.query(`REVOKE ALL ON ALL SEQUENCES IN SCHEMA "${servidor.esquema}" FROM PUBLIC`);
    await cliente.query('COMMIT');
   } catch (error) { await cliente.query('ROLLBACK'); throw error; }
  });
}
