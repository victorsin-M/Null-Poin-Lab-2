export type Frecuencia = 'semanal' | 'mensual' | 'anual' | 'desconocida';
export type Periodo = 'semanal' | 'mensual';
export interface SuscripcionFinanciera { monto: number | null; moneda: string; frecuencia: Frecuencia | null; estado: string | null }
export interface TopeFinanciero { tipo: string; estado: string; promedio_semanal: number }
export interface PresupuestoFinanciero { periodo: Periodo; monto_total: number; estado: 'propuesto' | 'aprobado' }

export function topeSemanal(promedio: number) { return promedio * 0.9; }

/** Los montos no convertibles se excluyen y se cuentan, nunca se inventan. */
export function costoAnual(monto: number, frecuencia: Frecuencia | null): number | null {
  switch (frecuencia) {
    case 'semanal': return monto * 52;
    case 'mensual': return monto * 12;
    case 'anual': return monto;
    default: return null;
  }
}
export function normalizarAPeriodo(monto: number, frecuencia: Frecuencia | null, periodo: Periodo): number | null {
  const anual = costoAnual(monto, frecuencia);
  return anual === null ? null : anual / (periodo === 'semanal' ? 52 : 12);
}
export function calcularPresupuesto(presupuestos: PresupuestoFinanciero[], suscripciones: SuscripcionFinanciera[], topes: TopeFinanciero[], tipoCambioUsd?: number) {
  const presupuesto = presupuestos.find(p => p.estado === 'aprobado') ?? presupuestos.find(p => p.estado === 'propuesto');
  if (!presupuesto) return null;
  let comprometido = 0, excluidas = 0, estimado = false;
  for (const s of suscripciones) {
    if (s.estado !== 'activa') continue;
    if (s.monto === null || s.frecuencia === null || s.frecuencia === 'desconocida') { excluidas++; continue; }
    if (s.moneda !== 'MXN' && (s.moneda !== 'USD' || !tipoCambioUsd || !Number.isFinite(tipoCambioUsd) || tipoCambioUsd <= 0)) { excluidas++; continue; }
    const convertido = s.moneda === 'USD' ? s.monto * tipoCambioUsd! : s.monto;
    if (s.moneda === 'USD') estimado = true;
    comprometido += normalizarAPeriodo(convertido, s.frecuencia, presupuesto.periodo)!;
  }
  for (const t of topes) {
    if (t.tipo === 'poner_tope' && (t.estado === 'aprobada' || t.estado === 'ejecutada')) {
      comprometido += normalizarAPeriodo(topeSemanal(t.promedio_semanal), 'semanal', presupuesto.periodo)!;
    }
  }
  return { ...presupuesto, comprometido, disponible: presupuesto.monto_total - comprometido, estimado, excluidas };
}
