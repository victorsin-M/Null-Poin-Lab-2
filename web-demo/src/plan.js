export function centavos(s) {
 const m=String(s).match(/^(0|[1-9]\d{0,8})(?:\.(\d{1,2}))?$/); if(!m) throw Error('Usa montos válidos con hasta dos decimales.'); return Number(m[1])*100+Number((m[2]||'').padEnd(2,'0'));
}
export function calcular(d,hoy=new Date()) {
 const total=centavos(d.total), ahorrado=centavos(d.ahorrado), presupuesto=centavos(d.presupuesto), fijos=centavos(d.fijos);
 if(!d.nombre.trim()||d.nombre.length>100||total<=0||ahorrado>total) throw Error('Revisa el nombre y los montos de tu meta.');
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(d.limite)) throw Error('Elige un mes límite válido.');
 const [y,m]=d.limite.split('-').map(Number), meses=(y-hoy.getFullYear())*12+m-(hoy.getMonth()+1);
 const suscripciones=d.suscripciones.reduce((a,s)=>{if(!s.nombre.trim()||s.nombre.length>100) throw Error('Revisa el nombre de cada suscripción.');return a+centavos(s.costo)},0);
 if(!Number.isSafeInteger(suscripciones)) throw Error('Monto demasiado grande.');
 const restante=total-ahorrado,margen=presupuesto-fijos-suscripciones,mensual=meses>0?Math.ceil(restante/meses):null;
 const estado=restante===0?'lograda':meses<=0?'vencida':margen<=0?'sin-capacidad':margen<mensual?'insuficiente':'viable';
 return {total,ahorrado,restante,meses,margen,mensual,estado,faltante:mensual===null?null:Math.max(0,mensual-Math.max(0,margen)),alternativo:margen>0?Math.ceil(restante/margen):null};
}
export const formato=n=>new Intl.NumberFormat('es-MX',{style:'currency',currency:'MXN'}).format(n/100);
