import { costoAnual, reglas } from './nucleo.js';
const centavos = v => { if(!/^(0|[1-9]\d{0,8})(\.\d{1,2})?$/.test(String(v))) throw Error('Usa montos válidos con hasta dos decimales.'); return Math.round(Number(v)*100); };
export function validarPerfil(p) {
 const nombre=String(p.nombre||'').trim(); if(!nombre||nombre.length>100) throw Error('Escribe un nombre para tu meta (máximo 100 caracteres).');
 const total=centavos(p.total), ahorrado=centavos(p.ahorrado), presupuesto=centavos(p.presupuesto), fijos=centavos(p.fijos);
 if(!total||ahorrado>total) throw Error('Revisa el total y el ahorro de tu meta.');
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(p.limite)) throw Error('Elige un mes límite válido.');
 return {nombre,total:String(p.total),ahorrado:String(p.ahorrado),limite:p.limite,presupuesto:String(p.presupuesto),fijos:String(p.fijos)};
}
export function calcularPlan(p,perfil,hoy=new Date()) {
 const v=validarPerfil(perfil), total=centavos(v.total), ahorrado=centavos(v.ahorrado), presupuesto=centavos(v.presupuesto), fijos=centavos(v.fijos), incluidas=[], excluidas=[];
 for(const s of p.suscripciones) {
  let motivo=''; if(s.estado!=='activa') motivo=`Estado: ${s.estado}`; else if(s.moneda!=='MXN') motivo='Moneda desconocida o distinta de MXN'; else if(s.monto===undefined || !Number.isFinite(s.monto)) motivo='Monto desconocido'; else if(costoAnual(s.monto,s.frecuencia)===null) motivo='Frecuencia desconocida';
  if(motivo) excluidas.push({suscripcion:s,motivo}); else incluidas.push({suscripcion:s,mensual:costoAnual(s.monto,s.frecuencia)/12});
 }
 const mensualSubs=incluidas.reduce((a,x)=>a+x.mensual,0), margen=presupuesto/100-fijos/100-mensualSubs, restante=(total-ahorrado)/100;
 const [y,m]=v.limite.split('-').map(Number), meses=(y-hoy.getFullYear())*12+m-hoy.getMonth()-1, mensual=meses>0?restante/meses:null;
 const estado=restante===0?'lograda':meses<=0?'vencida':margen<=0?'sin-capacidad':margen<mensual?'insuficiente':'viable';
 const recomendaciones=incluidas.slice().sort((a,b)=>b.mensual-a.mensual).map(({suscripcion:s,mensual:c})=>({tipo:'bajar_plan',objetivo_id:s.id,motivo_corto:`Revisar opciones: cuesta ${c.toFixed(2)} MXN al mes en promedio.`,ahorro_anual_estimado:0}));
 const dudosas=p.suscripciones.some(s=>s.estado!=='activa'||s.confianza!==undefined&&s.confianza<0.8||s.proximo_cobro&&s.proximo_cobro<hoy.toISOString().slice(0,10));
 return {incluidas,excluidas,mensualSubs,margen,restante,meses,mensual,estado,faltante:mensual===null?null:Math.max(0,mensual-Math.max(0,margen)),recomendaciones,reglas:reglas(p),provisional:!incluidas.length||excluidas.length>0||dudosas||estado==='vencida'||p.suscripciones.some(s=>estadoCobro(p,s,hoy)==='incierto')};
}

export function estadoCobro(p,s,hoy=new Date()) {
 const eventos=p.eventos_pago.filter(e=>e.suscripcion_id===s.id&&e.fecha).sort((a,b)=>b.fecha.localeCompare(a.fecha));
 const ultimo=eventos[0];
 if(s.estado!=='activa'||s.confianza!==undefined&&s.confianza<0.8||!ultimo||!['cargo','confirmacion_pedido'].includes(ultimo.tipo)) return 'incierto';
 if(s.frecuencia==='mensual') {const limite=new Date(hoy);limite.setUTCMonth(limite.getUTCMonth()-1);if(ultimo.fecha<limite.toISOString().slice(0,10))return 'incierto';}
 return 'confirmado';
}
const alternativa=(p,s)=>p.suscripciones.some(x=>x.id!==s.id&&x.nombre_norm===s.nombre_norm&&x.plan&&s.plan&&x.plan!==s.plan&&x.moneda===s.moneda&&Number.isFinite(x.monto)&&Number.isFinite(s.monto)&&costoAnual(x.monto,x.frecuencia)!==null&&costoAnual(s.monto,s.frecuencia)!==null&&costoAnual(x.monto,x.frecuencia)<costoAnual(s.monto,s.frecuencia));
export function propuestasAutomaticas(p,hoy=new Date()) {
 if(p.datos!=='reales')return [];
 return p.suscripciones.flatMap(s=>{const incierto=estadoCobro(p,s,hoy)==='incierto';if(!incierto&&alternativa(p,s))return [];return [{tipo:incierto?'revisar_pago':'mantener',objetivo_id:s.id,motivo_corto:incierto?'El estado o la fecha del pago es incierto; revisa el cobro.':'El servicio tiene un cobro confirmado.',ahorro_anual_estimado:0}];});
}
export function recomendacionesLocales(p,resultado,hoy=new Date()) {
 return p.suscripciones.map(s=>{const incierto=estadoCobro(p,s,hoy)==='incierto';const bajar=!incierto&&alternativa(p,s)&&(resultado.margen<=0||resultado.faltante>0);return {objetivo_id:s.id,tipo:incierto?'revisar_pago':bajar?'bajar_plan':'mantener',motivo_corto:incierto?'El estado o la fecha del pago es incierto; revisa el cobro.':bajar?'Hay un plan alternativo menos costoso y tu margen requiere revisi\u00f3n.':'El cobro est\u00e1 confirmado; revisa las opciones seg\u00fan tus necesidades.'};});
}
