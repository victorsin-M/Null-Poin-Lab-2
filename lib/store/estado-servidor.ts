import { readdir } from 'node:fs/promises';
import path from 'node:path';
import type { Db } from './db';
export async function estadoMigraciones(db: Db, esquema: string): Promise<'esquema_pendiente' | 'migrado'> {
 const actual = await db.query<{ esquema: string | null }>('SELECT current_schema() AS esquema');
 if (actual.rows[0]?.esquema !== esquema) return 'esquema_pendiente';
 const existe = await db.query<{ existe: string | null }>("SELECT to_regclass('migraciones')::text AS existe");
 if (!existe.rows[0]?.existe) return 'esquema_pendiente';
 const aplicadas = await db.query<{ nombre: string }>('SELECT nombre FROM migraciones');
 const archivos = (await readdir(path.join(process.cwd(), 'supabase', 'migrations'))).filter(f => f.endsWith('.sql'));
 return archivos.some(f => !aplicadas.rows.some(a => a.nombre === f)) ? 'esquema_pendiente' : 'migrado';
}
