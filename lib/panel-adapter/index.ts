import { verificarMarca, DatosIncompatibles } from '../store/marca.ts';
import { modoReal } from '../config.ts';
import { z } from 'zod';
import { obtenerDbListo } from '../store/conexion.ts';
import * as acciones from '../actions/index.ts';
import {
  obtenerPanoramaSchema,
  registrarHallazgosSchema,
  fijarPresupuestoSchema,
  proponerAccionSchema,
  reportarResultadoSchema,
} from '../actions/contrato.ts';
import type { Db } from '../store/db.ts';
const definiciones = {
  obtener_panorama: {
    tipo: 'lectura',
    descripcion: 'Consulta el panorama',
    esquema: obtenerPanoramaSchema,
    ejecutar: acciones.obtenerPanorama,
  },
  registrar_hallazgos: {
    tipo: 'escritura',
    descripcion: 'Registra hallazgos',
    esquema: registrarHallazgosSchema,
    ejecutar: acciones.registrarHallazgos,
  },
  fijar_presupuesto: {
    tipo: 'escritura',
    descripcion: 'Propone un presupuesto',
    esquema: fijarPresupuestoSchema,
    ejecutar: acciones.fijarPresupuesto,
  },
  proponer_accion: {
    tipo: 'escritura',
    descripcion: 'Propone una acción',
    esquema: proponerAccionSchema,
    ejecutar: acciones.proponerAccion,
  },
  reportar_resultado: {
    tipo: 'escritura',
    descripcion: 'Registra un resultado',
    esquema: reportarResultadoSchema,
    ejecutar: acciones.reportarResultado,
  },
} as const;
export const manifiesto = Object.entries(definiciones).map(([nombre, d]) => ({
  nombre,
  tipo: d.tipo,
  descripcion: d.descripcion,
  esquemaEntrada: z.toJSONSchema(d.esquema),
}));
export async function invocar(nombre: string, entrada: unknown, db?: Db) {
  try {
    const d = definiciones[nombre as keyof typeof definiciones];
    if (!d) {
      return { ok: false, error: 'accion_desconocida' };
    }
    const destino = db ?? await obtenerDbListo();
    const marca = await verificarMarca(destino, modoReal());
    if (d.tipo === 'escritura' && marca === 'ejemplo') {
      throw new DatosIncompatibles();
    }
    const resultado = await d.ejecutar(destino, entrada);
    return d.tipo === 'lectura' ? resultado : { ok: true, ...resultado };
  } catch (error) {
    if (error instanceof Error && error.message === 'esquema_pendiente') return { ok: false, error: 'esquema_pendiente' };
    return { ok: false, error: 'entrada_o_estado_invalido' };
  }
}
