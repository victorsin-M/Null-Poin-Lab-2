import { z } from 'zod';
import { suscripcionSchema, monedaSchema } from '../store/suscripciones.ts';
const nombre = z.string().min(1).max(100);
const numero = z.number().nonnegative();
export const coberturaSchema = z.strictObject({ unidad:z.enum(['hilos','mensajes']), revisados:z.number().int().min(0).max(200), ventana_dias:z.number().int().min(1).max(420), descartados:z.number().int().nonnegative(), sin_clasificar:z.number().int().nonnegative() });
export const obtenerPanoramaSchema = z.strictObject({});
export const registrarHallazgosSchema = z.strictObject({
 suscripciones:z.array(suscripcionSchema),
 eventos_pago:z.array(z.strictObject({nombre_norm:nombre, tipo:z.enum(['cargo','fallo','confirmacion_pedido','pedido_prepago','vencimiento_proximo','plan_terminado']), fecha:z.iso.date().nullable(), monto:numero.nullable().optional(), moneda:monedaSchema.nullable().optional()})),
 habitos:z.array(z.strictObject({comercio_norm:nombre,categoria:z.string().max(100).nullable().optional(),n_eventos:z.number().int().nonnegative(),total_ventana:numero,ventana_dias:z.number().int().positive(),promedio_semanal:numero})),
 descartes:z.array(z.strictObject({comercio_norm:nombre,motivo_codigo:z.enum(['marketing','unico','codigo_acceso','aviso_cuenta','personal','no_recurrente']),n_correos:z.number().int().nonnegative()})), cobertura:coberturaSchema.optional()
});
export const fijarPresupuestoSchema = z.strictObject({periodo:z.enum(['semanal','mensual']),monto_total:numero});
export const proponerAccionSchema = z.strictObject({tipo:z.enum(['mantener','bajar_plan','cancelar','poner_tope','revisar_pago','renovar_plan']),objetivo_id:z.uuid(),motivo_corto:z.string().min(1).max(140),ahorro_anual_estimado:numero});
export const reportarResultadoSchema = z.strictObject({accion_id:z.uuid(),estado:z.enum(['ejecutada','listo_para_confirmar','fallida']),enlace_guia:z.url().optional()});
