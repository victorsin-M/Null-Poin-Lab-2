import { crearDbMemoria } from '../lib/store/pglite';
import { migrar } from '../lib/store/migrar';
import { cargarEjemplo } from '../lib/simulacion/agentes';
import { invocar } from '../lib/panel-adapter';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import { crearServidor, configuracionServidor, CODIGOS_TLS } from '../lib/store/servidor';
import { migrarServidor } from '../lib/store/migrar-servidor';
import { estadoMigraciones } from '../lib/store/estado-servidor';

const anterior = { ...process.env };
let pg: PGlite;
let socket: PGLiteSocketServer;
beforeAll(async () => {
 pg = await PGlite.create();
 socket = new PGLiteSocketServer({ db: pg, host: '127.0.0.1', port: 0 });
 await socket.start();
 const puerto = socket.getServerConn().match(/(\d+)$/)?.[1];
 if (!puerto) throw Error('puerto');
 Object.assign(process.env, { PANEL_PG_URL: `postgres://usuario:clave@127.0.0.1:${puerto}/postgres`, PANEL_PG_SCHEMA: 'margen_prueba', PANEL_PG_TLS: '0', PANEL_DATOS_REALES: '0' });
 delete process.env.PANEL_PG_CA;
}, 30000);
afterAll(async () => { await socket?.stop(); await pg?.close(); process.env = anterior; });
test('migracion, repeticion, confirmacion y esquema ocupado', async () => {
 const servidor = crearServidor();
 try {
  expect(await estadoMigraciones(servidor.db, servidor.esquema)).toBe('esquema_pendiente');
  process.env.PANEL_DATOS_REALES = '1';
  await expect(migrarServidor(servidor, 'margen_prueba')).rejects.toThrow('postgres_modo_real');
  process.env.PANEL_DATOS_REALES = '0';
  await expect(migrarServidor(servidor, 'otro')).rejects.toThrow('confirmacion_invalida');
  await pg.exec('CREATE SCHEMA margen_prueba; CREATE TABLE margen_prueba.ajena (id int)');
  await expect(migrarServidor(servidor, 'margen_prueba')).rejects.toThrow('esquema_ocupado');
  await pg.exec('DROP TABLE margen_prueba.ajena');
  await migrarServidor(servidor, 'margen_prueba');
  await migrarServidor(servidor, 'margen_prueba');
  expect(await estadoMigraciones(servidor.db, servidor.esquema)).toBe('migrado');
  const tablas = await pg.query<{ nspname: string }>("select n.nspname from pg_class c join pg_namespace n on n.oid=c.relnamespace where c.relname='suscripciones'");
  expect(tablas.rows).toEqual([{ nspname: 'margen_prueba' }]);
 } finally { await servidor.pool.end(); }
}, 30000);
test('rechaza modo real, parametros extra, esquema invalido y TLS inseguro', () => {
 process.env.PANEL_DATOS_REALES = '1';
 expect(() => crearServidor()).toThrow('postgres_modo_real');
 process.env.PANEL_DATOS_REALES = '0';
 const url = process.env.PANEL_PG_URL!;
 process.env.PANEL_PG_URL = url + '?extra=1';
 expect(() => configuracionServidor()).toThrow('conexion_invalida');
 process.env.PANEL_PG_URL = url + '?sslmode=disable';
 expect(() => configuracionServidor()).toThrow('tls_obligatorio');
 process.env.PANEL_PG_URL = 'postgres://u:secreto@example.com/db';
 expect(() => configuracionServidor()).toThrow('tls_obligatorio');
 process.env.PANEL_PG_URL = url;
 process.env.PANEL_PG_SCHEMA = 'public';
 expect(() => configuracionServidor()).toThrow('esquema_invalido');
 process.env.PANEL_PG_SCHEMA = 'margen_prueba';
});

 test('panorama equivalente en PGlite y pg', async () => {
 const { db, cerrar } = crearDbMemoria();
 const servidor = crearServidor();
 try {
  await migrar(db);
  await migrarServidor(servidor, 'margen_prueba');
  expect(await cargarEjemplo(db)).toEqual(await cargarEjemplo(servidor.db));
  const normalizar = (v: unknown): unknown => {
   if (v instanceof Date) return '<fecha>';
   if (Array.isArray(v)) return v.map(normalizar);
   if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, /(^id$|_id$)/.test(k) ? '<id>' : /fecha|_at$/.test(k) && x !== null ? '<fecha>' : normalizar(x)]));
   return v;
  };
  const directo = await invocar('obtener_panorama', {}, db);
  const remoto = await invocar('obtener_panorama', {}, servidor.db);
  expect(directo).toMatchObject({ datos: 'ejemplo' });
  expect(normalizar(remoto)).toEqual(normalizar(directo));
 } finally { await servidor.pool.end(); await cerrar(); }
}, 30000);

test('preserva los codigos TLS y oculta errores desconocidos', async () => {
 const servidor = crearServidor();
 try {
  for (const codigo of [...CODIGOS_TLS, 'OTRO']) {
   const spy = vi.spyOn(servidor.pool, 'connect').mockRejectedValueOnce(Object.assign(new Error('sensible'), { code: codigo }) as never);
   await expect(servidor.db.query('SELECT 1')).rejects.toThrow(codigo === 'OTRO' ? 'error_servidor' : codigo);
   spy.mockRestore();
  }
 } finally { await servidor.pool.end(); }
});
