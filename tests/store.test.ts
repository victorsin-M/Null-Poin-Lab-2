import { readdirSync } from 'node:fs';
import { beforeAll, afterAll, expect, test } from 'vitest';
import { crearDbMemoria } from '../lib/store/pglite';
import type { Db } from '../lib/store/db';
import { migrar } from '../lib/store/migrar';
import { guardarSuscripcion, listarSuscripciones } from '../lib/store/suscripciones';
const { db, cerrar } = crearDbMemoria();
beforeAll(async () => { await migrar(db); }, 30000);
afterAll(async () => { await cerrar(); });
test('siete tablas y privacidad del esquema', async () => {
 const names = ['suscripciones','eventos_pago','habitos','descartes','presupuesto','acciones','registro'];
 const tables = await db.query<{table_name:string}>("SELECT table_name FROM information_schema.tables WHERE table_schema='public'");
 expect(tables.rows.map(r=>r.table_name)).toEqual(expect.arrayContaining(names));
 const cols = await db.query<{column_name:string}>("SELECT column_name FROM information_schema.columns WHERE table_schema='public'");
 expect(cols.rows.some(r=>/^(asunto|cuerpo|subject|body)$/i.test(r.column_name))).toBe(false);
});
test('migración y upsert repetibles', async () => {
 await migrar(db);
 const input = {nombre_norm:'servicio_ficticio', plan:null, frecuencia:'mensual', evidencia:[{id:'ejemplo_1',fecha:'2026-01-01'}]};
 const first = await guardarSuscripcion(db,input), second = await guardarSuscripcion(db,input);
 expect(second.id).toBe(first.id);
 const rows = await listarSuscripciones(db); expect(rows).toHaveLength(1); expect(rows[0]).toMatchObject({id:first.id,nombre_norm:'servicio_ficticio', evidencia:input.evidencia});
 expect((await db.query('SELECT * FROM migraciones')).rows).toHaveLength(readdirSync('supabase/migrations').filter(f => f.endsWith('.sql')).length);
});
test('restricciones SQL y evidencia estricta', async () => {
 await expect(db.query("INSERT INTO suscripciones (nombre_norm, frecuencia) VALUES ('x','invalida')")).rejects.toThrow();
 await expect(db.query('INSERT INTO acciones (motivo_corto) VALUES ($1)', ['x'.repeat(141)])).rejects.toThrow();
 await expect(db.query('INSERT INTO registro (mensaje_corto) VALUES ($1)', ['x'.repeat(141)])).rejects.toThrow();
 await expect(guardarSuscripcion(db,{nombre_norm:'x', evidencia:[{id:'prueba',fecha:'2026-01-01', cuerpo:'texto'}]})).rejects.toThrow();
 await expect(guardarSuscripcion(db,{nombre_norm:'x', evidencia:[{id:'texto con espacios',fecha:'2026-01-01'}]})).rejects.toThrow();
});


test('guardar suscripción acepta un Db independiente', async () => {
  const consultas: { sql: string; params?: unknown[] }[] = [];
  const falso: Db = {
    async query<T>(sql: string, params?: unknown[]) {
      consultas.push({ sql, params });
      return { rows: [{ id: 'id-ficticio' } as T] };
    },
    async exec() {},
    async transaction(fn) { return fn(this); },
  };
  expect(await guardarSuscripcion(falso, { nombre_norm: 'ficticio' })).toEqual({ id: 'id-ficticio' });
  expect(consultas[0].params?.[0]).toBe('ficticio');
});

test('valores por omisión y restricciones de metadatos', async () => {
 const r=await db.query<{estado:string}>("INSERT INTO presupuesto (periodo,monto_total,moneda) VALUES ('mensual',10,'MXN') RETURNING estado");
 expect(r.rows[0].estado).toBe('propuesto');
 await expect(db.query("INSERT INTO panel_meta (clave,valor) VALUES ('otro','x')")).rejects.toThrow();
});
