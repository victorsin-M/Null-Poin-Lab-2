import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import assert from 'node:assert/strict';
import net from 'node:net';
import path from 'node:path';
import { mkdir, rm } from 'node:fs/promises';
const port = Number(process.env.PORT || 3101),
  base = `http://127.0.0.1:${port}`,
  root = path.resolve('.data'),
  name = `verificacion-demo-${Date.now()}-${process.pid}`,
  dir = path.join(root, name),
  realDir = path.join(root, name + '-real'),
  secret = randomBytes(32).toString('hex');
const probe = net.createServer();
await new Promise((ok, fail) => probe.once('error', fail).listen(port, '127.0.0.1', ok));
await new Promise((ok) => probe.close(ok));
await mkdir(root, { recursive: true });
await mkdir(dir);
let server;
async function start(real = false, directorio = real ? realDir : dir) {
  server = spawn(
    process.execPath,
    ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', String(port)],
    {
      env: {
        ...process.env,
        PGLITE_DIR: directorio,
        PANEL_DATOS_REALES: real ? '1' : '0',
        PANEL_UI_SECRET: secret,
      },
      stdio: 'inherit',
    },
  );
  for (let i = 0; i < 100; i++) {
    if (server.exitCode !== null) {
      throw Error('Servidor terminó');
    }
    try {
      await fetch(base);
      return;
    } catch {
      await delay(200);
    }
  }
  throw Error('Servidor no inició');
}
async function stop() {
  if (server && server.exitCode === null) {
    const done = new Promise((ok) => server.once('exit', ok));
    server.kill();
    await done;
  }
  server = undefined;
}
let token;
async function session() {
  const r = await fetch(base + '/api/ui/token', { headers: { origin: base } });
  assert.equal(r.status, 200);
  token = (await r.json()).token;
}
async function request(route, method = 'POST', body, headers = {}) {
  return fetch(base + route, {
    method,
    headers: {
      origin: base,
      'x-token-ui': token,
      ...(body ? { 'content-type': 'application/json' } : {}),
      ...headers,
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}
async function panorama() {
  const r = await fetch(base + '/api/panel/obtener_panorama', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{}',
  });
  assert.equal(r.status, 200);
  return r.json();
}
try {
  await start();
  assert.equal((await fetch(base + '/api/ui/bootstrap', { method: 'POST' })).status, 403);
  await session();
  assert.equal(
    (await request('/api/ui/bootstrap', 'POST', undefined, { 'x-token-ui': 'incorrecto' }))
      .status,
    403,
  );
  assert.equal(
    (
      await request('/api/ui/bootstrap', 'POST', undefined, {
        origin: 'http://localhost:3101',
      })
    ).status,
    403,
  );
  assert.equal((await request('/api/ui/bootstrap')).status, 200);
  let p = await panorama();
  assert.equal(p.datos, 'ejemplo');
  assert.equal(p.cobertura.unidad, 'hilos');
  assert.equal(
    p.descartes.reduce((n, x) => n + x.n_correos, 0),
    p.cobertura.descartados,
  );
  const a = p.acciones.find(
    (x) => x.objetivo_tipo === 'suscripcion' && x.estado === 'pendiente',
  );
  assert.ok(a);
  assert.equal((await request(`/api/ui/acciones/${a.id}/aprobar`)).status, 200);
  const g = await request('/api/ui/gestor', 'POST', { accion_id: a.id });
  assert.equal(g.status, 200);
  const result = await g.json();
  assert.equal(result.estado, 'listo_para_confirmar');
  assert.ok(result.guia.enlace_guia);
  const registro = (await panorama()).registro.filter((x) => x.agente === 'gestor');
  assert.ok(
    registro.length >= 2 && registro.every((x) => x.mensaje_corto.startsWith('[simulado]')),
  );
  await stop();
  await start();
  await session();
  p = await panorama();
  assert.equal(p.acciones.find((x) => x.id === a.id).estado, 'listo_para_confirmar');
  assert.equal((await request(`/api/ui/acciones/${a.id}/deshacer`)).status, 200);
  assert.equal((await request('/api/ui/ejemplo', 'DELETE')).status, 200);
  assert.equal((await request('/api/ui/bootstrap')).status, 200);
  assert.equal((await panorama()).datos, 'ejemplo');
  await stop();
  await mkdir(realDir);
  await start(true);
  await session();
  const boot = await (await request('/api/ui/bootstrap')).json();
  assert.equal(boot.creado, false);
  assert.equal(boot.modo, 'real');
  assert.equal((await request('/api/ui/ejemplo')).status, 409);
  assert.equal((await request('/api/ui/ejemplo', 'DELETE')).status, 409);
  assert.equal(
    (
      await fetch(base + '/api/panel/obtener_panorama', {
        method: 'POST',
        headers: { origin: 'http://ajeno', 'content-type': 'application/json' },
        body: '{}',
      })
    ).status,
    403,
  );
  assert.equal((await panorama()).suscripciones.length, 0);
  await stop();
  await start(true, dir);
  await session();
  assert.equal((await request('/api/ui/bootstrap')).status, 409);
  assert.equal((await panorama()).ok, false);
  console.log('Modo real aislado: bootstrap sin ejemplo, 409 y origen ajeno 403.');
  console.log(
    'Demo: sesión, 403, ejemplo, aprobación, guía, persistencia, deshacer y reinicio correctos.',
  );
} finally {
  try {
    await stop();
  } finally {
    if (path.dirname(dir) !== root || !name.startsWith('verificacion-demo-')) {
      throw Error('Directorio inválido');
    }
    await rm(dir, { recursive: true, force: true });
    if (
      path.dirname(realDir) !== root ||
      !path.basename(realDir).startsWith('verificacion-demo-')
    ) {
      throw Error('Directorio invalido');
    }
    await rm(realDir, { recursive: true, force: true });
  }
}
