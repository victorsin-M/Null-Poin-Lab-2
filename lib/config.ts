export const TIPO_CAMBIO_USD = process.env.TIPO_CAMBIO_USD ? Number(process.env.TIPO_CAMBIO_USD) : undefined;

export const UMBRAL_HABITO_SEMANAL = Number(process.env.UMBRAL_HABITO_SEMANAL ?? 100);
export const MIN_EVENTOS_HABITO = 8;

export const modoReal = () => process.env.PANEL_DATOS_REALES === '1';
