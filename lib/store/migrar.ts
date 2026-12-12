import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import type { Db } from './db';
export async function migrar(db: Db) {
 const dir = path.join(process.cwd(), 'supabase', 'migrations');
 const files = (await readdir(dir)).filter(f => f.endsWith('.sql')).sort();
 await db.transaction(async tx => {
  await tx.exec('CREATE TABLE IF NOT EXISTS migraciones (nombre text PRIMARY KEY)');
  for (const file of files) {
   const found = await tx.query('SELECT nombre FROM migraciones WHERE nombre = $1', [file]);
   if (!found.rows.length) {
    await tx.exec(await readFile(path.join(dir, file), 'utf8'));
    await tx.query('INSERT INTO migraciones (nombre) VALUES ($1)', [file]);
   }
  }
 });
}
