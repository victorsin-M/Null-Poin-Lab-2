import directorio from './directorio.js';

const s = (maxLength, values) => ({ type: 'string', maxLength, ...(values ? { enum: values } : {}) });
const n = (maximum = 1000000000) => ({ type: 'number', minimum: 0, maximum });
const entero = (maximum = 1000000000) => ({ type: 'integer', minimum: 0, maximum });
const obj = (properties, required = Object.keys(properties)) => ({ type: 'object', properties, required, additionalProperties: false });
const arr = (items, maxItems) => ({ type: 'array', items, maxItems });
const id = s(36), nombre = s(60), moneda = s(3, ['MXN','USD','EUR']);
const frecuencia = s(11, ['semanal','mensual','anual','desconocida']);
const tipo = s(20, ['mantener','bajar_plan','cancelar','poner_tope','revisar_pago','renovar_plan']);
const estadoAccion = s(24, ['pendiente','aprobada','rechazada','deshecha','ejecutada','listo_para_confirmar','fallida']);
const subEntrada = obj({ nombre_norm:nombre, plan:s(60), monto:n(), moneda, frecuencia, origen_frecuencia:s(9,['declarada','observada']), proximo_cobro:s(10), confianza:n(1) }, ['nombre_norm']);
const eventoEntrada = obj({ nombre_norm:nombre, tipo:s(24,['cargo','fallo','confirmacion_pedido','pedido_prepago','vencimiento_proximo','plan_terminado']), fecha:s(10), monto:n(), moneda }, ['nombre_norm','tipo']);
const habitoEntrada = obj({ comercio_norm:nombre,categoria:s(40),n_eventos:entero(),total_ventana:n(),ventana_dias:entero(420),promedio_semanal:n() }, ['comercio_norm','n_eventos','total_ventana','ventana_dias']);
const descarte = obj({ comercio_norm:nombre,motivo_codigo:s(20,['marketing','unico','codigo_acceso','aviso_cuenta','personal','no_recurrente']),n_correos:entero() });
const cobertura = obj({ unidad:s(8,['hilos','mensajes']), revisados:entero(200), ventana_dias:entero(420), descartados:entero(), sin_clasificar:entero() });
const sub = obj({ ...subEntrada.properties,id,estado:s(20,['activa','en_riesgo','vencida','por_confirmar','cancelada']) }, ['id','nombre_norm','estado']);
const evento = obj({ ...eventoEntrada.properties,id,suscripcion_id:id }, ['id','suscripcion_id','nombre_norm','tipo']);
const habito = obj({ ...habitoEntrada.properties,promedio_semanal:n(7000000000),id }, ['id','comercio_norm','n_eventos','total_ventana','ventana_dias','promedio_semanal']);
const presupuesto = obj({ periodo:s(7,['semanal','mensual']),monto_total:n(),estado:s(9,['propuesto','aprobado']) });
const accion = obj({id,tipo,objetivo_id:id,motivo_corto:s(140),ahorro_anual_estimado:n(),estado:estadoAccion,enlace_guia:s(200)},['id','tipo','objetivo_id','motivo_corto','ahorro_anual_estimado','estado']);
const registro = obj({agente:s(10,['detective','estratega','gestor']),mensaje_corto:s(160)});
const panoramaSchema = obj({ datos:s(9,['ejemplo','reales','sin_datos']),revision:entero(),suscripciones:arr(sub,30),eventos_pago:arr(evento,60),habitos:arr(habito,20),descartes:arr(descarte,20),presupuestos:arr(presupuesto,2),acciones:arr(accion,40),registro:arr(registro,20),cobertura,presupuesto:obj({...presupuesto.properties,comprometido:n(2000000000000),disponible:{type:'number',minimum:-2000000000000,maximum:1000000000},estimado:{type:'boolean'},excluidas:entero(30)}),error:s(6,['failed']) }, ['datos','revision','suscripciones','eventos_pago','habitos','descartes','presupuestos','acciones','registro']);
export const ESQUEMAS = {
 obtener_panorama:{input:obj({}),output:panoramaSchema},
 registrar_hallazgos:{input:obj({suscripciones:arr(subEntrada,30),eventos_pago:arr(eventoEntrada,60),habitos:arr(habitoEntrada,20),descartes:arr(descarte,20),cobertura},['suscripciones','eventos_pago','habitos','descartes'])},
 fijar_presupuesto:{input:obj({periodo:s(7,['semanal','mensual']),monto_total:n()})},
 proponer_accion:{input:obj({tipo,objetivo_id:id,motivo_corto:s(140),ahorro_anual_estimado:n()})},
 reportar_resultado:{input:obj({accion_id:id,estado:s(24,['ejecutada','listo_para_confirmar','fallida']),enlace_guia:s(200)},['accion_id','estado'])}
};
export const LIMITES = {suscripciones:30,eventos_pago:60,habitos:20,descartes:20,acciones:40,registro:100};
export function validar(e,v) {
 if (e.type==='object') return v!==null && typeof v==='object' && !Array.isArray(v) && Object.keys(v).every(k=>k in e.properties && validar(e.properties[k],v[k])) && e.required.every(k=>Object.hasOwn(v,k));
 if (e.type==='array') return Array.isArray(v) && v.length<=e.maxItems && v.every(x=>validar(e.items,x));
 if (e.type==='string') return typeof v==='string' && v.length<=e.maxLength && (!e.enum || e.enum.includes(v));
 if (e.type==='number'||e.type==='integer') return typeof v==='number' && Number.isFinite(v) && v>=e.minimum && v<=e.maximum && (e.type!=='integer'||Number.isInteger(v));
 return e.type==='boolean' && typeof v==='boolean';
}
export const estadoVacio = () => ({datos:'sin_datos',revision:0,suscripciones:[],eventos_pago:[],habitos:[],descartes:[],presupuestos:[],acciones:[],registro:[]});
export function costoAnual(m,f) { return f==='semanal'?m*52:f==='mensual'?m*12:f==='anual'?m:null; }
export function calcularEstado(eventos) {
 if (!eventos.length || eventos.some(e=>!e.fecha || !fechaValida(e.fecha)) || eventos.every(e=>e.tipo==='pedido_prepago')) return 'por_confirmar';
 const fecha=eventos.map(e=>e.fecha).sort().at(-1);
 const estados=new Set(eventos.filter(e=>e.fecha===fecha).map(e=>e.tipo==='plan_terminado'?'vencida':['fallo','vencimiento_proximo'].includes(e.tipo)?'en_riesgo':'activa'));
 return estados.size===1?[...estados][0]:'por_confirmar';
}
export function calcularPresupuesto(ps,ss,topes) {
 const p=ps.find(x=>x.estado==='aprobado')||ps.find(x=>x.estado==='propuesto'); if(!p)return undefined;
 let comprometido=0,excluidas=0;
 for(const x of ss.filter(x=>x.estado==='activa')) {const anual=costoAnual(x.monto,x.frecuencia);if(x.monto===undefined||anual===null||x.moneda!=='MXN'){excluidas++;continue;} comprometido+=anual/(p.periodo==='semanal'?52:12);}
 for(const t of topes) if(t.tipo==='poner_tope'&&['aprobada','ejecutada'].includes(t.estado)) comprometido+=t.promedio_semanal*.9*52/(p.periodo==='semanal'?52:12);
 return {...p,comprometido,disponible:p.monto_total-comprometido,estimado:false,excluidas};
}
export function reglas(p,umbral=100) {
 const propuestas=[],noHabitos=[];
 for(const x of p.suscripciones){const es=p.eventos_pago.filter(e=>e.suscripcion_id===x.id&&e.fecha).sort((a,b)=>b.fecha.localeCompare(a.fecha));const ult=es.filter(e=>e.fecha===es[0]?.fecha);let t,m;if(x.estado==='en_riesgo'&&ult.some(e=>e.tipo==='vencimiento_proximo')){t='renovar_plan';m='El plan está por vencer.';}else if(x.estado==='en_riesgo'&&ult.some(e=>e.tipo==='fallo')){t='revisar_pago';m='El último pago falló.';}else if(x.estado==='activa'&&!ult.some(e=>e.tipo==='vencimiento_proximo')){t='mantener';m='La suscripción está activa.';}if(t)propuestas.push({tipo:t,objetivo_id:x.id,motivo_corto:m,ahorro_anual_estimado:0});}
 for(const h of p.habitos){if(h.n_eventos<8||h.ventana_dias>56){noHabitos.push(h.comercio_norm);continue;}if(h.promedio_semanal>umbral)propuestas.push({tipo:'poner_tope',objetivo_id:h.id,motivo_corto:'Reducir 10 % del promedio semanal.',ahorro_anual_estimado:h.promedio_semanal*.1*52});}return {propuestas,noHabitos};
}
const fechaValida = x => /^\d{4}-\d{2}-\d{2}$/.test(x) && !Number.isNaN(Date.parse(x)) && new Date(x).toISOString().slice(0,10)===x;
const uuidValido = x => /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(x);
function semantica(v,k='') { if(typeof v==='string'){if(!v.trim()||/[\u0000-\u001f\u007f]/.test(v))return false;if(['fecha','proximo_cobro'].includes(k)&&!fechaValida(v))return false;if(['objetivo_id','accion_id'].includes(k)&&!uuidValido(v))return false;} if(Array.isArray(v))return v.every(x=>semantica(x));if(v&&typeof v==='object')return Object.entries(v).every(([a,b])=>semantica(b,a));if(['ventana_dias'].includes(k)&&v<1)return false;return true; }
export function nuevoId(){const b=crypto.getRandomValues(new Uint8Array(16));b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;const h=[...b].map(x=>x.toString(16).padStart(2,'0')).join('');return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`;}
const fallo = (estado,error)=>({estado,respuesta:{ok:false,error}});
export function panorama(e){const p=structuredClone(e);p.registro=p.registro.slice(-20).reverse();const topes=p.acciones.map(a=>({...a,promedio_semanal:p.habitos.find(h=>h.id===a.objetivo_id)?.promedio_semanal||0}));const b=calcularPresupuesto(p.presupuestos,p.suscripciones,topes);if(b)p.presupuesto=b;return p;}
export function aplicarAccion(original,nombre,entrada,ctx={}) {
 if(!ESQUEMAS[nombre]||!validar(ESQUEMAS[nombre].input,entrada)||!semantica(entrada))return fallo(original,'invalid');
 if(nombre==='obtener_panorama')return {estado:original,respuesta:panorama(original)};
 if(original.datos==='ejemplo'&&!ctx.ejemplo)return fallo(original,'conflict');
 const e=structuredClone(original), idgen=ctx.nuevoId||nuevoId;
 if(nombre==='registrar_hallazgos'){
  for(const x of entrada.suscripciones){let s=e.suscripciones.find(y=>y.nombre_norm===x.nombre_norm&&(y.plan||'')===(x.plan||''));if(s)Object.assign(s,x);else e.suscripciones.push({...x,id:idgen(),estado:'por_confirmar'});}
  for(const x of entrada.eventos_pago){const ss=e.suscripciones.filter(y=>y.nombre_norm===x.nombre_norm);if(ss.length!==1)return fallo(original,'not_found');if(!e.eventos_pago.some(y=>y.suscripcion_id===ss[0].id&&y.tipo===x.tipo&&y.fecha===x.fecha))e.eventos_pago.push({...x,id:idgen(),suscripcion_id:ss[0].id});}
  for(const x of e.suscripciones)x.estado=calcularEstado(e.eventos_pago.filter(y=>y.suscripcion_id===x.id));
  for(const x of entrada.habitos){const h={...x,promedio_semanal:x.total_ventana*7/x.ventana_dias};const old=e.habitos.find(y=>y.comercio_norm===x.comercio_norm);if(old)Object.assign(old,h);else e.habitos.push({...h,id:idgen()});}
  for(const x of entrada.descartes){e.descartes=e.descartes.filter(y=>y.comercio_norm!==x.comercio_norm||y.motivo_codigo!==x.motivo_codigo);e.descartes.push(x);}
  if(entrada.cobertura){e.cobertura=entrada.cobertura;const c=entrada.cobertura;e.registro.push({agente:'detective',mensaje_corto:`Revisé ${c.revisados} ${c.unidad} en ${c.ventana_dias} días; ${c.descartados} descartados, ${c.sin_clasificar} sin clasificar`});}
 } else if(nombre==='fijar_presupuesto'){e.presupuestos=e.presupuestos.filter(x=>x.estado!=='propuesto');e.presupuestos.push({...entrada,estado:'propuesto'});e.registro.push({agente:'estratega',mensaje_corto:'Propuse un presupuesto.'});}
 else if(nombre==='proponer_accion'){const lista=entrada.tipo==='poner_tope'?e.habitos:e.suscripciones;if(!lista.some(x=>x.id===entrada.objetivo_id))return fallo(original,'not_found');if(!e.acciones.some(x=>x.tipo===entrada.tipo&&x.objetivo_id===entrada.objetivo_id&&x.estado==='pendiente'))e.acciones.push({...entrada,id:idgen(),estado:'pendiente'});}
 else if(nombre==='reportar_resultado'){const a=e.acciones.find(x=>x.id===entrada.accion_id);if(!a)return fallo(original,'not_found');if(a.estado!=='aprobada')return fallo(original,'conflict');if(entrada.enlace_guia&&!directorio.some(x=>x.nombre_norm===e.suscripciones.find(s=>s.id===a.objetivo_id)?.nombre_norm&&x.enlace_guia===entrada.enlace_guia))return fallo(original,'invalid');a.estado=entrada.estado;if(entrada.enlace_guia)a.enlace_guia=entrada.enlace_guia;e.registro.push({agente:'gestor',mensaje_corto:'Registré el resultado de la acción.'});}
 for(const [k,max] of Object.entries(LIMITES))if(k!=='registro'&&e[k].length>max)return fallo(original,'invalid');
 e.registro=e.registro.slice(-100);e.revision++;if(e.datos==='sin_datos')e.datos='reales';return {estado:e,respuesta:{ok:true,revision:String(e.revision)}};
}
export function decidir(e,id,decision){const x=structuredClone(e),a=x.acciones.find(y=>y.id===id);if(!a)return fallo(e,'not_found');if(decision==='aprobar'&&a.tipo==='poner_tope'&&x.acciones.some(y=>y.id!==id&&y.tipo==='poner_tope'&&y.objetivo_id===a.objetivo_id&&['aprobada','ejecutada'].includes(y.estado)))return fallo(e,'conflict');if(!(['aprobar','rechazar'].includes(decision)&&a.estado==='pendiente'||decision==='deshacer'&&['aprobada','rechazada','listo_para_confirmar'].includes(a.estado)))return fallo(e,'conflict');a.estado=decision==='aprobar'?'aprobada':decision==='rechazar'?'rechazada':'deshecha';x.revision++;return {estado:x,respuesta:{ok:true,revision:String(x.revision)}};}
export function aprobarPresupuesto(e){const x=structuredClone(e),p=x.presupuestos.find(y=>y.estado==='propuesto');if(!p)return fallo(e,'conflict');x.presupuestos=x.presupuestos.filter(y=>y.estado!=='aprobado');p.estado='aprobado';x.revision++;return {estado:x,respuesta:{ok:true,revision:String(x.revision)}};}
export function ejecutarGestor(e,id){const a=e.acciones.find(x=>x.id===id);if(!a||a.estado!=='aprobada')return fallo(e,'conflict');const guia=directorio.find(x=>x.nombre_norm===e.suscripciones.find(s=>s.id===a.objetivo_id)?.nombre_norm);const r=aplicarAccion(e,'reportar_resultado',{accion_id:id,estado:guia?'listo_para_confirmar':'ejecutada',...(guia?{enlace_guia:guia.enlace_guia}:{})},{ejemplo:true});if(r.respuesta.ok)r.estado.registro.push({agente:'gestor',mensaje_corto:'[simulado] Preparé el resultado para revisión.'});return r;}
export function vaciar(e){const x=estadoVacio();x.revision=e.revision+1;return {estado:x,respuesta:{ok:true,revision:String(x.revision)}};}
export function borrarEjemplo(e){return e.datos==='ejemplo'?vaciar(e):fallo(e,'conflict');}
export function cargarEjemplo(e){if(e.datos!=='sin_datos'||['suscripciones','eventos_pago','habitos','descartes','presupuestos','acciones','registro'].some(k=>e[k].length))return fallo(e,'conflict');const h={suscripciones:[{nombre_norm:'spotify',plan:'Familiar',monto:199,moneda:'MXN',frecuencia:'mensual',origen_frecuencia:'declarada'},{nombre_norm:'netflix',plan:'Estándar',monto:249,moneda:'MXN',frecuencia:'mensual',origen_frecuencia:'declarada'},{nombre_norm:'disney',plan:'Anual',monto:1599,moneda:'MXN',frecuencia:'anual',origen_frecuencia:'declarada'},{nombre_norm:'youtube',plan:'Individual',monto:139,moneda:'MXN',frecuencia:'mensual',origen_frecuencia:'declarada'}],eventos_pago:[{nombre_norm:'spotify',tipo:'cargo',fecha:'2026-11-02'},{nombre_norm:'netflix',tipo:'fallo',fecha:'2026-12-01'},{nombre_norm:'disney',tipo:'vencimiento_proximo',fecha:'2026-12-05'},{nombre_norm:'youtube',tipo:'cargo',fecha:'2026-11-15'}],habitos:[{comercio_norm:'café aurora',categoria:'Cafeterías',n_eventos:18,total_ventana:3200,ventana_dias:56},{comercio_norm:'mercado verde',categoria:'Supermercado',n_eventos:12,total_ventana:6400,ventana_dias:56},{comercio_norm:'viajes ocasionales',categoria:'Transporte',n_eventos:3,total_ventana:550,ventana_dias:270}],descartes:[{comercio_norm:'tienda ficticia',motivo_codigo:'marketing',n_correos:70}],cobertura:{unidad:'hilos',revisados:84,ventana_dias:270,descartados:70,sin_clasificar:4}};let x=aplicarAccion(e,'registrar_hallazgos',h).estado;x=aplicarAccion(x,'fijar_presupuesto',{periodo:'mensual',monto_total:6500}).estado;for(const a of reglas(x).propuestas)x=aplicarAccion(x,'proponer_accion',a).estado;x.datos='ejemplo';x.registro=x.registro.map(r=>({...r,mensaje_corto:`[simulado] ${r.mensaje_corto}`}));x.registro.push({agente:'detective',mensaje_corto:'[simulado] Analicé datos de ejemplo.'});return {estado:x,respuesta:{ok:true,revision:String(x.revision)}};}
