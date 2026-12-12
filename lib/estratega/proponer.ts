import type { Db } from '../store/db.ts';
import { obtenerPanorama, proponerAccion } from '../actions/index.ts';
import { reglas } from './reglas.ts';

export async function proponer(db: Db) {
  return db.transaction(async tx => {
    const aislada: Db = { ...tx, transaction: fn => fn(tx) };
    const panorama = await obtenerPanorama(aislada, {});
    const resultado = reglas(panorama);
    const propuestas: { tipo: string; objetivo: string; nueva: boolean }[] = [];
    for (const accion of resultado.propuestas) {
      const existe = await tx.query('SELECT 1 FROM acciones WHERE tipo=$1 AND objetivo_id=$2', [accion.tipo, accion.objetivo_id]);
      if (!existe.rows.length) await proponerAccion(aislada, accion);
      const objetivo = panorama.suscripciones.find(s => s.id === accion.objetivo_id)?.nombre_norm
        ?? panorama.habitos.find(h => h.id === accion.objetivo_id)?.comercio_norm;
      propuestas.push({ tipo: accion.tipo, objetivo: String(objetivo ?? ''), nueva: !existe.rows.length });
    }
    return { propuestas, no_habitos: resultado.noHabitos };
  });
}
