import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { notasSchema } from './esquema';
export async function leerNotas() {
  try {
    return notasSchema.parse(JSON.parse(await readFile(join(process.cwd(), '.data', 'notas-privadas.json'), 'utf8'))).notas;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw e;
  }
}
