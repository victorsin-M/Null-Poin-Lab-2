import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import assert from 'node:assert/strict';
import net from 'node:net';
import path from 'node:path';
import { mkdir, rm } from 'node:fs/promises';
const port = Number(process.env.PORT || 3100), base = `http://127.0.0.1:${port}`, url = base + '/api/dev/suscripciones';
const probe = net.createServer();
await new Promise((resolve,reject) => probe.once('error',reject).listen(port,'127.0.0.1',resolve));
await new Promise(resolve=>probe.close(resolve));
const raiz = path.resolve('.data');
const nombre = `verificacion-${Date.now()}-${process.pid}`;
const directorio = path.join(raiz, nombre);
if (path.dirname(directorio) !== raiz || !nombre.startsWith('verificacion-')) {
  throw new Error('Directorio de verificación inválido');
}
await mkdir(raiz, { recursive: true });
await mkdir(directorio); // Falla si ya existe; nunca reutiliza datos previos.
let server;
async function start(enabled) {
 server = spawn(process.execPath, ['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p',String(port)], {env:{...process.env,PGLITE_DIR:directorio,HABILITAR_RUTA_PRUEBA:enabled?'1':'0'},stdio:'inherit'});
 for(let i=0;i<100;i++) { if(server.exitCode!==null) throw Error('Servidor terminó antes de estar listo'); try { await fetch(url); return; } catch { await delay(200); } }
 throw Error('El servidor no inició');
}
async function stop() { if(server && server.exitCode===null) { const ended = new Promise(resolve=>server.once('exit',resolve)); server.kill(); await ended; } server=undefined; }
try {
 await start(true);
 const input={nombre_norm:'servicio_prueba',plan:null,monto:99,frecuencia:'mensual',estado:'activa',evidencia:[{id:'prueba_001',fecha:'2026-01-01'}]};
 const send=body=>fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
 const post=await send(input); assert.equal(post.status,201); const {id}=await post.json(); assert.ok(id);
 let rows=await (await fetch(url)).json(); assert.ok(rows.some(r=>r.id===id));
 assert.equal((await send({nombre_norm:'prueba',frecuencia:'invalida'})).status,400);
 assert.equal((await send({...input,evidencia:[{id:'prueba',fecha:'2026-01-01',body:'texto'}]})).status,400);
 console.log('POST 201, GET incluye id, entrada inválida y evidencia con campo extra 400');
 const smoke=spawn(process.execPath,['scripts/humo.mjs',base],{stdio:'inherit'}); const smokeCode=await new Promise(resolve=>smoke.once('exit',resolve)); assert.equal(smokeCode,0);
 await stop(); await start(true);
 rows=await (await fetch(url)).json(); assert.ok(rows.some(r=>r.id===id)); console.log('Persistencia tras reinicio: id encontrado');
 await stop(); await start(false);
 assert.equal((await fetch(url)).status,404); assert.equal((await send(input)).status,404); console.log('Flag desactivado: GET y POST 404');
} finally {
  try { await stop(); }
  finally {
    if (path.dirname(directorio) !== raiz || !path.basename(directorio).startsWith('verificacion-')) {
      throw new Error('Se rechazó borrar un directorio inesperado');
    }
    await rm(directorio, { recursive: true, force: true });
  }
}

