import { NextResponse } from 'next/server';
import { obtenerDbListo } from '../store/conexion';
import type { Db } from '../store/db';
import { verificarMarca, DatosIncompatibles } from '../store/marca';
import { modoReal } from '../config';
import { autorizado } from './token';
import { Conflicto } from './controles';
export async function ejecutar(
  req: Request,
  fn: (db: Db) => Promise<unknown>,
  { soloDemo = false } = {},
) {
  if (!autorizado(req)) {
    return NextResponse.json({ ok: false, error: 'prohibido' }, { status: 403 });
  }
  if (soloDemo && modoReal()) {
    return NextResponse.json({ ok: false, error: 'conflicto' }, { status: 409 });
  }
  try {
    const db = await obtenerDbListo();
    await verificarMarca(db, modoReal());
    return NextResponse.json(await fn(db));
  } catch (e) {
    const conflicto = e instanceof Conflicto || e instanceof DatosIncompatibles;
    return NextResponse.json(
      { ok: false, error: conflicto ? 'conflicto' : e instanceof Error && e.message === 'esquema_pendiente' ? 'esquema_pendiente' : 'error' },
      { status: conflicto ? 409 : 500 },
    );
  }
}
