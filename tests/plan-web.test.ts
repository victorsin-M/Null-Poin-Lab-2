import {describe,it,expect} from 'vitest';
import {calcular,centavos} from '../web-demo/src/plan.js';
const base={nombre:'Viaje',total:'12000',ahorrado:'3000',limite:'2027-06',presupuesto:'5000',fijos:'2000',suscripciones:[]};
const hoy=new Date(2026,11,1);
describe('plan personal',()=>{it('calcula centavos, plazo y estados',()=>{expect(calcular(base,hoy).mensual).toBe(150000);expect(calcular(base,hoy).estado).toBe('viable');expect(calcular({...base,presupuesto:'2500'},hoy)).toMatchObject({estado:'insuficiente',faltante:100000,alternativo:18});expect(calcular({...base,presupuesto:'1000'},hoy).estado).toBe('sin-capacidad');expect(calcular({...base,ahorrado:'12000'},hoy).estado).toBe('lograda');expect(calcular(base,new Date(2027,6,1)).estado).toBe('vencida');expect(centavos('0.01')).toBe(1);expect(()=>centavos('1.001')).toThrow();});});
