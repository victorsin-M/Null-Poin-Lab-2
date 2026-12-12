import type { Db } from '../store/db';
import { incrementarRevision } from '../actions';
export class Conflicto extends Error {}
export async function decidir(db: Db, id: string, decision: string) {
  if (!['aprobar', 'rechazar', 'deshacer'].includes(decision)) {
    throw new Conflicto();
  }
  return db.transaction(async (tx) => {
    if (decision === 'aprobar') {
      const duplicada = await tx.query(
        `
      SELECT 1 FROM acciones nueva JOIN acciones existente ON
      existente.objetivo_id=nueva.objetivo_id AND existente.objetivo_tipo='habito' AND
      existente.tipo='poner_tope' AND existente.estado IN ('aprobada','ejecutada') AND
      existente.id<>nueva.id WHERE nueva.id::text=$1 AND nueva.tipo='poner_tope'
    `,
        [id],
      );
      if (duplicada.rows.length) {
        throw new Conflicto();
      }
    }
    const estados =
      decision === 'deshacer'
        ? ['aprobada', 'rechazada', 'listo_para_confirmar']
        : ['pendiente'];
    const nuevo =
      decision === 'aprobar' ? 'aprobada' : decision === 'rechazar' ? 'rechazada' : 'deshecha';
    const r = await tx.query<{ id: string }>(
      'UPDATE acciones SET estado=$1,resuelto_en=now() WHERE id::text=$2 AND estado=ANY($3::text[]) RETURNING id',
      [nuevo, id, estados],
    );
    if (!r.rows.length) {
      throw new Conflicto();
    }
    return { ok: true, estado: nuevo, revision: await incrementarRevision(tx) };
  });
}
export async function aprobarPresupuesto(db: Db) {
  return db.transaction(async (tx) => {
    const p = await tx.query<{ id: string }>(
      "SELECT id FROM presupuesto WHERE estado='propuesto' ORDER BY actualizado_en DESC LIMIT 1",
    );
    if (!p.rows.length) {
      throw new Conflicto();
    }
    await tx.query("DELETE FROM presupuesto WHERE estado='aprobado'");
    await tx.query("UPDATE presupuesto SET estado='aprobado' WHERE id=$1", [p.rows[0].id]);
    return { ok: true, revision: await incrementarRevision(tx) };
  });
}
