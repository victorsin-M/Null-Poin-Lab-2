import { describe, it, expect } from 'vitest';
// @ts-ignore
import { estadoCobro, propuestasAutomaticas, recomendacionesLocales } from '../deska/margen/plan.js';
const hoy=new Date('2026-12-12T12:00:00Z');
const servicio={id:'a',nombre_norm:'servicio',estado:'activa',frecuencia:'mensual',monto:100,moneda:'MXN'};
const base={datos:'reales',suscripciones:[servicio],eventos_pago:[{suscripcion_id:'a',tipo:'cargo',fecha:'2026-11-06'}]};
describe('propuestas automáticas',()=>{
 it('marca incierto un cobro mensual antiguo y propone revisarlo',()=>{expect(estadoCobro(base,servicio,hoy)).toBe('incierto');expect(propuestasAutomaticas(base,hoy)[0].tipo).toBe('revisar_pago');});
 it('no depende del perfil y omite ejemplos',()=>{expect(propuestasAutomaticas({...base,perfil:{presupuesto:1}},hoy)).toEqual(propuestasAutomaticas({...base,perfil:{presupuesto:99999}},hoy));expect(propuestasAutomaticas({...base,datos:'ejemplo'},hoy)).toEqual([]);});
 it('produce una recomendación por servicio y coincide al revisar pagos',()=>{expect(recomendacionesLocales(base,{margen:0,faltante:1},hoy).map((x:any)=>x.tipo)).toEqual(['revisar_pago']);});
 it('mantiene solo un cobro confirmado',()=>{const p={...base,eventos_pago:[{suscripcion_id:'a',tipo:'cargo',fecha:'2026-12-01'}]};expect(propuestasAutomaticas(p,hoy)[0].tipo).toBe('mantener');});
});
