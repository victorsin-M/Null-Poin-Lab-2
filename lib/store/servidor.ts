import type { Db, Ejecutor } from './db';
import { readFileSync } from 'node:fs';
import { Pool, types, type PoolClient } from 'pg';

export const CODIGOS_TLS = ['SELF_SIGNED_CERT_IN_CHAIN', 'UNABLE_TO_VERIFY_LEAF_SIGNATURE', 'CERT_HAS_EXPIRED', 'DEPTH_ZERO_SELF_SIGNED_CERT', 'ERR_TLS_CERT_ALTNAME_INVALID', 'ECONNREFUSED', 'ETIMEDOUT'];

export function configuracionServidor() {
  const esquema = process.env.PANEL_PG_SCHEMA ?? '';
  if (!/^margen_[a-z0-9_]{1,40}$/.test(esquema)) throw new Error('esquema_invalido');
  let url: URL;
  try { url = new URL(process.env.PANEL_PG_URL ?? ''); } catch { throw new Error('conexion_invalida'); }
  if (!['postgres:', 'postgresql:'].includes(url.protocol)) throw new Error('conexion_invalida');
  for (const key of url.searchParams.keys()) {
   if (!['sslmode'].includes(key)) throw new Error('conexion_invalida');
  }
  if (url.searchParams.getAll('sslmode').some(v => v.toLowerCase() === 'disable')) throw new Error('tls_obligatorio');
  const sinTls = process.env.PANEL_PG_TLS === '0';
  if (sinTls && !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) throw new Error('tls_obligatorio');
  for (const key of ['sslmode', 'sslrootcert', 'sslcert', 'sslkey', 'ssl']) url.searchParams.delete(key);
  let ca: string | undefined;
  try { if (process.env.PANEL_PG_CA) ca = readFileSync(process.env.PANEL_PG_CA, 'utf8'); }
  catch { throw new Error('ca_invalida'); }
  return { esquema, connectionString: url.toString(), ssl: sinTls ? false as const : { rejectUnauthorized: true, ...(ca ? { ca } : {}) } };
}

function ejecutor(client: PoolClient): Ejecutor {
 return {
  async query<T>(sql: string, params?: unknown[]) { const r = await client.query(sql, params); return { rows: r.rows as T[] }; },
  async exec(sql: string) { await client.query(sql); },
 };
}
export function crearServidor() {
 if (process.env.PANEL_DATOS_REALES === '1') throw new Error('postgres_modo_real');
 const config = configuracionServidor();
 const pool = new Pool({ connectionString: config.connectionString, ssl: config.ssl, max: 1, connectionTimeoutMillis: 5000,
  types: { getTypeParser: (oid, format) => oid === 1700 && format !== 'binary' ? Number : types.getTypeParser(oid, format) },
 });
 pool.on('error', () => {});
 async function conCliente<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  let client: PoolClient | undefined;
  try {
   client = await pool.connect();
   await client.query(`SET search_path TO "${config.esquema}"`);
   return await fn(client);
  } catch (error) {
   if (error instanceof Error && ['confirmacion_invalida', 'esquema_ocupado', 'esquema_invalido'].includes(error.message)) throw error;
   const codigo = (error as { code?: unknown })?.code;
   if (typeof codigo === 'string' && CODIGOS_TLS.includes(codigo)) throw new Error(codigo);
   throw new Error('error_servidor');
  }
  finally { client?.release(); }
 }
 const db: Db = {
  query: (sql, params) => conCliente(c => ejecutor(c).query(sql, params)),
  exec: sql => conCliente(c => ejecutor(c).exec(sql)),
  transaction: fn => conCliente(async c => {
   await c.query('BEGIN');
   try { const valor = await fn(ejecutor(c)); await c.query('COMMIT'); return valor; }
   catch (e) { await c.query('ROLLBACK'); throw e; }
  }),
 };
 return { db, pool, esquema: config.esquema, conCliente };
}
