export type TipoEvento = 'cargo' | 'fallo' | 'confirmacion_pedido' | 'pedido_prepago' | 'vencimiento_proximo' | 'plan_terminado';
export interface EventoEstado { tipo: TipoEvento; fecha: string | null }
export function calcularEstado(eventos: EventoEstado[]): 'activa' | 'en_riesgo' | 'vencida' | 'por_confirmar' {
  if (!eventos.length || eventos.some(e => !e.fecha || !/^\d{4}-\d{2}-\d{2}$/.test(e.fecha) || Number.isNaN(Date.parse(e.fecha)))) return 'por_confirmar';
  if (eventos.every(e => e.tipo === 'pedido_prepago')) return 'por_confirmar';
  const relevantes = eventos.slice().sort ( (a, b) => a.fecha!.localeCompare(b.fecha!));
  if (!relevantes.length) return 'por_confirmar';
  const ultimaFecha = relevantes[relevantes.length - 1].fecha;
  const ultimos = relevantes.filter(e => e.fecha === ultimaFecha);
  const estados = new Set(ultimos.map(e => e.tipo === 'plan_terminado' ? 'vencida' : e.tipo === 'fallo' || e.tipo === 'vencimiento_proximo' ? 'en_riesgo' : 'activa'));
  return estados.size === 1 ? [...estados][0] as 'activa' | 'en_riesgo' | 'vencida' : 'por_confirmar';
}
