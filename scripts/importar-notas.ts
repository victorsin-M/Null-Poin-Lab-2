import { open, lstat, link, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { notasSchema } from '../lib/notas/esquema.ts';

async function main() {
  if (process.argv.length !== 2 || process.platform !== 'win32') throw Error('destino');
  const chunks: Buffer[] = []; let size = 0;
  for await (const part of process.stdin) { const b = Buffer.from(part); size += b.length; if (size > 1024 * 1024) throw Error('entrada'); chunks.push(b); }
  let contenido: unknown;
  try { contenido = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { throw Error('entrada'); }
  const parsed = notasSchema.safeParse(contenido);
  if (!parsed.success) throw Error('entrada');
  const dir = join(process.cwd(), '.data');
  const st = await lstat(dir);
  if (!st.isDirectory() || st.isSymbolicLink()) throw Error('destino');
  const destino = join(dir, 'notas-privadas.json');
  const lock = join(dir, 'notas-privadas.lock');
  const temp = join(dir, `.notas-${randomUUID()}.tmp`);
  const bloqueo = await open(lock, 'wx');
  let creado = false;
  try {
    const f = await open(temp, 'wx'); creado = true;
    try {
      const sid = execFileSync('whoami.exe', ['/user', '/fo', 'csv', '/nh'], { encoding: 'utf8', windowsHide: true }).match(/S-1-\d+(?:-\d+)+/)?.[0];
      if (!sid) throw Error('permisos');
      execFileSync('icacls.exe', [temp, '/inheritance:r', '/grant:r', `*${sid}:(F)`], { stdio: 'ignore', windowsHide: true });
      await f.writeFile(JSON.stringify(parsed.data), 'utf8');
      await f.sync();
    } finally { await f.close(); }
    await link(temp, destino);
    console.log(JSON.stringify({ notas: parsed.data.notas.length }));
  } finally {
    if (creado) await unlink(temp).catch(() => {});
    await bloqueo.close(); await unlink(lock).catch(() => {});
  }
}
main().catch((e: unknown) => { const codigo = e instanceof Error && ['entrada', 'destino', 'permisos'].includes(e.message) ? e.message : 'escritura'; console.error(JSON.stringify({ error: codigo })); process.exitCode = 1; });
