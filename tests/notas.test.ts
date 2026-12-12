import { test, expect, vi } from 'vitest';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { notasSchema } from '../lib/notas/esquema';
import { emitirToken } from '../lib/ui/token';
import { GET } from '../app/api/ui/notas/route';
import { leerNotas } from '../lib/notas/archivo';
vi.mock('../lib/notas/archivo', () => ({ leerNotas: vi.fn() }));
const notas = { version: 1, procedencia: 'manual', notas: [
  { tipo: 'suscripcion_vencida', servicio: 'Ejemplo', mes_aviso: '2024-03', nota: 'Observación ficticia' },
  { tipo: 'renovacion_no_confirmada', servicio: 'Ejemplo', nota: 'Sin confirmar' },
  { tipo: 'paquetes_moviles', moneda: 'MXN', conteo: 2, precio_unitario: { min: 5, max: 8 }, recarga: { monto: 3 }, estimacion_reportada: { monto: 12, periodo: 'mensual' } },
  { tipo: 'excluida', motivo: 'gratuita', servicio: 'Otro' },
] };
test('contrato estricto y rangos', () => {
  expect(notasSchema.safeParse(notas).success).toBe(true);
  for (const entrada of [
    { ...notas, fecha: '2024-03-01' },
    { ...notas, notas: [{ ...notas.notas[0], evento: 'pago' }] },
    { ...notas, notas: [{ ...notas.notas[3], monto: 1 }] },
    { ...notas, notas: [{ ...notas.notas[2], total: 1 }] },
    { ...notas, notas: [{ ...notas.notas[2], conteo: 0 }] },
    { ...notas, notas: [{ ...notas.notas[2], precio_unitario: { min: 9, max: 2 } }] },
    { ...notas, notas: [{ ...notas.notas[0], mes_aviso: '2024-13' }] },
    { ...notas, notas: Array(51).fill(notas.notas[0]) },
  ]) expect(notasSchema.safeParse(entrada).success).toBe(false);
});
test('ruta restringida y errores sin contenido', async () => {
  const token = emitirToken();
  const req = (url: string, headers: Record<string,string>) => new Request(url, { headers });
  const local = 'http://127.0.0.1:3000/api/ui/notas';
  vi.stubEnv('PANEL_DATOS_REALES', '0');
  expect((await GET(req(local, {}))).status).toBe(404);
  vi.stubEnv('PANEL_DATOS_REALES', '1');
  expect((await GET(req(local, {}))).status).toBe(403);
  expect((await GET(req('http://ejemplo.test/api/ui/notas', { origin: 'http://ejemplo.test', 'x-token-ui': token }))).status).toBe(403);
  expect((await GET(req(local, { origin: 'http://otro.test', 'x-token-ui': token }))).status).toBe(403);
  vi.mocked(leerNotas).mockRejectedValueOnce(new Error('contenido sensible'));
  const res = await GET(req(local, { origin: 'http://127.0.0.1:3000', 'x-token-ui': token }));
  expect(res.status).toBe(500); expect(await res.text()).not.toContain('contenido sensible');
  vi.mocked(leerNotas).mockResolvedValueOnce([]);
  expect((await GET(req(local, { 'sec-fetch-site': 'same-origin', 'x-token-ui': token }))).status).toBe(200);
  vi.unstubAllEnvs();
});
test.skipIf(process.platform !== 'win32')('importador exclusivo y salida sin datos en directorio temporal', () => {
  const dir = mkdtempSync(join(tmpdir(), 'margen-notas-test-'));
  try {
    mkdirSync(join(dir, '.data'));
    const cli = resolve('node_modules/tsx/dist/cli.mjs'); const script = resolve('scripts/importar-notas.ts');
    const run = (input: string, args: string[] = []) => spawnSync(process.execPath, [cli, script, ...args], { cwd: dir, input, encoding: 'utf8' });
    const invalid = run('{}'); expect(invalid.status).not.toBe(0);
    const ok = run(JSON.stringify(notas)); expect(ok.status).toBe(0); expect(ok.stdout).toContain('"notas":4'); expect(ok.stdout).not.toContain('Ejemplo'); expect(ok.stdout).not.toContain('12');
    const path = join(dir, '.data', 'notas-privadas.json'); const before = readFileSync(path, 'utf8');
    expect(run(JSON.stringify(notas)).status).not.toBe(0); expect(run('{}').status).not.toBe(0); expect(run(JSON.stringify(notas), ['--destino', 'otro']).status).not.toBe(0);
    expect(readFileSync(path, 'utf8')).toBe(before);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}, 120000);
