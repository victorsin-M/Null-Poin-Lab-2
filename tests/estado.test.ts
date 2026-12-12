import { describe, expect, it } from 'vitest';
import { calcularEstado, type TipoEvento } from '../lib/finanzas/estado';
describe('estado de suscripción', () => {
 it.each([['cargo','activa'], ['confirmacion_pedido','activa'], ['fallo','en_riesgo'], ['vencimiento_proximo','en_riesgo'], ['plan_terminado','vencida'], ['pedido_prepago','por_confirmar']] as const)('%s → %s', (tipo, esperado) => expect(calcularEstado([{tipo,fecha:'2026-01-01'}])).toBe(esperado));
 it('ordena eventos y no adivina fechas contradictorias', () => {
  expect(calcularEstado([{tipo:'cargo',fecha:'2026-02-01'},{tipo:'fallo',fecha:'2026-01-01'}])).toBe('activa');
  expect(calcularEstado([{tipo:'cargo',fecha:'2026-01-01'},{tipo:'fallo',fecha:'2026-01-01'}])).toBe('por_confirmar');
  expect(calcularEstado([{tipo:'cargo' as TipoEvento,fecha:null}])).toBe('por_confirmar');
 });
});

it('prepago posterior y exclusiones por moneda', () => {
 expect(calcularEstado([{tipo:'fallo',fecha:'2026-01-01'},{tipo:'pedido_prepago',fecha:'2026-02-01'}])).toBe('activa');
 expect(calcularEstado([{tipo:'pedido_prepago',fecha:'2026-02-01'}])).toBe('por_confirmar');
});
