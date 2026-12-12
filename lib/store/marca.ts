import type { Ejecutor } from './db.ts';
export class DatosIncompatibles extends Error {}
export async function leerMarca(tx: Ejecutor): Promise<'ejemplo' | 'reales' | null> {
  const r = await tx.query<{ valor: 'ejemplo' | 'reales' }>(
    "SELECT valor FROM panel_meta WHERE clave='datos'",
  );
  return r.rows[0]?.valor ?? null;
}
export async function verificarMarca(db: Ejecutor, real: boolean) {
  const marca = await leerMarca(db);
  if ((real && marca === 'ejemplo') || (!real && marca === 'reales')) {
    throw new DatosIncompatibles();
  }
  return marca;
}
