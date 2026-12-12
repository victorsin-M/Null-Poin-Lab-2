import { readFileSync, unlinkSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';

const env = { ...process.env };
for (const key of Object.keys(env)) if (key === 'PANEL_DB' || key.startsWith('PANEL_PG_')) delete env[key];

const child = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '--hostname', '127.0.0.1'], {
  env: { ...env, PGLITE_DIR: '.data/privado', PANEL_DATOS_REALES: '1', PANEL_UI_SECRET: randomBytes(32).toString('hex') },
  stdio: 'inherit',
});
child.on('error', error => { console.error(error.message); process.exitCode = 1; });
child.on('exit', code => {
  try {
    if (readFileSync('.data/privado.lock', 'utf8').trim() === String(child.pid)) unlinkSync('.data/privado.lock');
  } catch (error) { if (error.code !== 'ENOENT') throw error; }
  process.exitCode = code ?? 1;
});
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
