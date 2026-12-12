import assert from 'node:assert/strict';
const url = new URL('/api/dev/suscripciones', process.argv[2] ?? 'http://127.0.0.1:3100');
const post = await fetch(url, {method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify({nombre_norm:'servicio_prueba', plan:null, monto:99, frecuencia:'mensual', estado:'activa', evidencia:[{id:'prueba_001',fecha:'2026-01-01'}]})});
assert.equal(post.status, 201); const {id} = await post.json(); assert.ok(id);
const get = await fetch(url); assert.equal(get.status, 200); assert.ok((await get.json()).some(row => row.id === id));
const invalid = await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({nombre_norm:'prueba',frecuencia:'invalida'})}); assert.equal(invalid.status,400);
console.log('POST 201 con id; GET incluye id; POST inválido 400');
