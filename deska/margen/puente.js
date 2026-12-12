import { estadoVacio, panorama } from './nucleo.js';
import { aplicarAccionPanel as aplicarAccion } from './gestor.js';

export function arrancar(deska, { alCambiar = () => {} } = {}) {
 let cola=Promise.resolve(), listo;
 const serial = fn => { const p=cola.then(fn,fn); cola=p.catch(()=>{}); return p; };
 const leer = async () => (await deska.storage.get('estado')) ?? estadoVacio();
 async function cambiar(fn) {
  for(let intento=0;intento<3;intento++) {
   const anterior=await leer(), resultado=fn(anterior);
   if(!resultado.respuesta.ok)return resultado.respuesta;
   const actual=await leer();
   if(actual.revision!==anterior.revision)continue;
   await deska.storage.set('estado',resultado.estado);
   alCambiar();return resultado.respuesta;
  }
  return {ok:false,error:'conflict'};
 }
 deska.on('agent.action', ({callId,action,input}) => {
  serial(async()=>{
   let respuesta;
   try { await listo; respuesta=action==='obtener_panorama'?aplicarAccion(await leer(),action,input).respuesta:await cambiar(e=>proponerSeguro(e,action,input)); }
   catch { respuesta=action==='obtener_panorama'?{...panorama(estadoVacio()),error:'failed'}:{ok:false,error:'failed'}; }
   await deska.agent.respond(callId,respuesta);
  }).catch(()=>{});
 });
 listo=Promise.resolve(deska.ready());
 const proponerSeguro=(e,accion,input)=>{ if(accion==='proponer_accion' && e.acciones.some(a=>a.tipo===input.tipo && a.objetivo_id===input.objetivo_id && ['pendiente','aprobada','rechazada','ejecutada','listo_para_confirmar'].includes(a.estado))) return {estado:e,respuesta:{ok:false,error:'conflict'}}; return aplicarAccion(e,accion,input); };
 return {listo,proponer:input=>serial(async()=>{try{await listo;return await cambiar(e=>proponerSeguro(e,'proponer_accion',input));}catch{return {ok:false,error:'failed'};}}),leerPerfil:()=>serial(async()=>{await listo;return (await deska.storage.get('perfil')) ?? null;}),guardarPerfil:perfil=>serial(async()=>{await listo;await deska.storage.set('perfil',perfil);}),operarUI: fn=>serial(async()=>{try{await listo;return await cambiar(fn);}catch{return {ok:false,error:'failed'};}}),leerPanorama:()=>serial(async()=>{try{await listo;return panorama(await leer());}catch{return {...panorama(estadoVacio()),error:'failed'};}})};
}
