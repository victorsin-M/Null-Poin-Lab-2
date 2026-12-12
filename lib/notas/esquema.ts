import { z } from 'zod';
const texto = z.string().trim().min(1).max(140);
const monto = z.number().finite().nonnegative();
const esquema = z.strictObject({ version: z.literal(1), procedencia: z.literal('manual'), notas: z.array(z.discriminatedUnion('tipo', [
  z.strictObject({ tipo: z.literal('suscripcion_vencida'), servicio: texto, mes_aviso: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/), nota: texto }),
  z.strictObject({ tipo: z.literal('renovacion_no_confirmada'), servicio: texto, nota: texto }),
  z.strictObject({ tipo: z.literal('paquetes_moviles'), moneda: z.literal('MXN'), conteo: z.number().int().min(1), precio_unitario: z.strictObject({ min: monto, max: monto }).refine(x => x.min <= x.max), recarga: z.strictObject({ monto }), estimacion_reportada: z.strictObject({ monto, periodo: z.literal('mensual') }) }),
  z.strictObject({ tipo: z.literal('excluida'), motivo: z.enum(['compra_unica', 'gratuita']), servicio: texto }),
])).max(50) });
export const notasSchema = esquema;
export type Nota = z.infer<typeof esquema>['notas'][number];
