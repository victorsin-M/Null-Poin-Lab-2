import { describe, expect, it } from 'vitest';
import { calcularPresupuesto, costoAnual, normalizarAPeriodo } from '../lib/finanzas/calculos';
describe('cálculos financieros', () => {
 it('normaliza todas las frecuencias', () => {
  expect(costoAnual(10, 'semanal')).toBe(520); expect(costoAnual(10, 'mensual')).toBe(120); expect(costoAnual(10, 'anual')).toBe(10); expect(costoAnual(10, 'desconocida')).toBeNull();
  expect(normalizarAPeriodo(52, 'anual', 'semanal')).toBe(1); expect(normalizarAPeriodo(10, 'semanal', 'mensual')).toBeCloseTo(130 / 3);
 });
 it('prefiere aprobado y conserva disponible negativo, exclusiones y estimaciones', () => {
  const resultado = calcularPresupuesto([{estado:'propuesto', periodo:'semanal', monto_total:1000}, {estado:'aprobado', periodo:'semanal', monto_total:20}], [{estado:'activa', moneda:'USD', monto:2, frecuencia:'semanal'}, {estado:'activa', moneda:'MXN', monto:5, frecuencia:'desconocida'}, {estado:'cancelada', moneda:'MXN', monto:100, frecuencia:'semanal'}], [{tipo:'poner_tope',estado:'aprobada',promedio_semanal:100}, {tipo:'poner_tope',estado:'pendiente',promedio_semanal:100}], 20);
  expect(resultado).toMatchObject({comprometido:130, disponible:-110, excluidas:1, estimado:true});
 });
});

it('excluye USD sin cotización y monedas distintas de MXN y USD', () => {
 const p=[{estado:'propuesto' as const,periodo:'mensual' as const,monto_total:100}];
 const s=[{estado:'activa',moneda:'USD',monto:10,frecuencia:'mensual' as const},{estado:'activa',moneda:'EUR',monto:10,frecuencia:'mensual' as const}];
 expect(calcularPresupuesto(p,s,[])).toMatchObject({excluidas:2,comprometido:0,estimado:false});
 expect(calcularPresupuesto(p,s,[],20)).toMatchObject({excluidas:1,comprometido:200,estimado:true});
});
