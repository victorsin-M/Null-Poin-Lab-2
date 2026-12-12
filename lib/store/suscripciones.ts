import { z } from 'zod';
import type { Ejecutor } from './db';
const evidencia = z.array(z.strictObject({ id: z.string().min(1).max(200).regex(/^[A-Za-z0-9_-]+$/), fecha: z.iso.date() }));
export const monedaSchema = z.string().regex(/^[A-Z]{3}$/);
export const suscripcionSchema = z.strictObject({
 nombre_norm: z.string().min(1).max(100), plan: z.string().max(100).nullable().default(null),
 monto: z.number().nonnegative().nullable().default(null), moneda: monedaSchema.default('MXN'),
 frecuencia: z.enum(['semanal','mensual','anual','desconocida']).nullable().default(null),
 origen_frecuencia: z.enum(['declarada','observada']).nullable().default(null), proximo_cobro: z.iso.date().nullable().optional(),
 estado: z.enum(['activa','en_riesgo','por_confirmar','vencida','cancelada']).nullable().default(null),
 confianza: z.number().min(0).max(1).nullable().default(null), evidencia: evidencia.default([])
});
export async function guardarSuscripcion(db: Ejecutor, entrada: unknown) {
 const s = suscripcionSchema.parse(entrada);
 const result = await db.query<{id: string}>(`INSERT INTO suscripciones (nombre_norm, plan, monto, moneda, frecuencia, origen_frecuencia, proximo_cobro, estado, confianza, evidencia)
 VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb)
 ON CONFLICT (nombre_norm, plan) DO UPDATE SET monto=EXCLUDED.monto, moneda=EXCLUDED.moneda, frecuencia=EXCLUDED.frecuencia, origen_frecuencia=EXCLUDED.origen_frecuencia, proximo_cobro=CASE WHEN $11 THEN EXCLUDED.proximo_cobro ELSE suscripciones.proximo_cobro END, estado=EXCLUDED.estado, confianza=EXCLUDED.confianza, evidencia=EXCLUDED.evidencia RETURNING id`,
 [s.nombre_norm,s.plan,s.monto,s.moneda,s.frecuencia,s.origen_frecuencia,s.proximo_cobro ?? null,s.estado,s.confianza,JSON.stringify(s.evidencia),Object.prototype.hasOwnProperty.call(entrada,"proximo_cobro")]);
 return result.rows[0];
}
export async function listarSuscripciones(db: Ejecutor) { return (await db.query('SELECT * FROM suscripciones ORDER BY creado_en, id')).rows; }
