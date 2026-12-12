import { MIN_EVENTOS_HABITO, UMBRAL_HABITO_SEMANAL } from '../config.ts';
type Evento = Record<string, unknown>;
type Item = Record<string, any>;
export function reglas(
  p: { suscripciones: Item[]; eventos_pago: Evento[]; habitos: Item[] },
  umbral = UMBRAL_HABITO_SEMANAL,
) {
  const propuestas: {
    tipo: 'mantener' | 'revisar_pago' | 'renovar_plan' | 'poner_tope';
    objetivo_id: string;
    motivo_corto: string;
    ahorro_anual_estimado: number;
  }[] = [];
  const noHabitos: string[] = [];
  for (const s of p.suscripciones) {
    const eventos = p.eventos_pago
      .filter((e) => e.suscripcion_id === s.id && e.fecha)
      .sort(
        (a, b) => new Date(String(b.fecha)).getTime() - new Date(String(a.fecha)).getTime(),
      );
    const ultimo = eventos[0];
    const ultimos = eventos.filter(
      (e) => new Date(String(e.fecha)).getTime() === new Date(String(ultimo?.fecha)).getTime(),
    );
    if (s.estado === 'en_riesgo' && ultimos.some((e) => e.tipo === 'vencimiento_proximo')) {
      propuestas.push({
        tipo: 'renovar_plan',
        objetivo_id: s.id,
        motivo_corto: 'El plan está por vencer.',
        ahorro_anual_estimado: 0,
      });
    } else if (s.estado === 'en_riesgo' && ultimos.some((e) => e.tipo === 'fallo')) {
      propuestas.push({
        tipo: 'revisar_pago',
        objetivo_id: s.id,
        motivo_corto: 'El último pago falló.',
        ahorro_anual_estimado: 0,
      });
    } else if (
      s.estado === 'activa' &&
      !ultimos.some((e) => e.tipo === 'vencimiento_proximo')
    ) {
      propuestas.push({
        tipo: 'mantener',
        objetivo_id: s.id,
        motivo_corto: 'La suscripción está activa.',
        ahorro_anual_estimado: 0,
      });
    }
  }
  for (const h of p.habitos) {
    if (h.n_eventos < MIN_EVENTOS_HABITO || h.ventana_dias > 56) {
      noHabitos.push(h.comercio_norm);
      continue;
    }
    if (h.promedio_semanal > umbral) {
      propuestas.push({
        tipo: 'poner_tope',
        objetivo_id: h.id,
        motivo_corto: 'Reducir 10 % del promedio semanal.',
        ahorro_anual_estimado: h.promedio_semanal * 0.1 * 52,
      });
    }
  }
  return { propuestas, noHabitos };
}
