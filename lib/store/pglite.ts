import { PGlite } from '@electric-sql/pglite';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import type { Db, Ejecutor } from './db';
import { modoReal } from '../config.ts';
import { resolverDestino } from './destino.ts';
import { tomarBloqueo, soltarBloqueo } from './bloqueo.ts';

function adaptarEjecutor(pg: Pick<PGlite, 'query' | 'exec'>): Ejecutor {
  return {
    async query<T>(sql: string, params?: unknown[]) {
      const result = await pg.query(sql, params);
      return { rows: result.rows as T[] };
    },
    async exec(sql: string) {
      await pg.exec(sql);
    },
  };
}

export function crearDbPglite(pg: PGlite): Db {
  return {
    ...adaptarEjecutor(pg),
    transaction: (fn) => pg.transaction((tx) => fn(adaptarEjecutor(tx))),
  };
}

export function crearDbMemoria() {
  const pg = new PGlite('memory://');
  return { db: crearDbPglite(pg), cerrar: () => pg.close() };
}

const globalDb = globalThis as typeof globalThis & {
  __panelDb?: Db;
  __panelPg?: PGlite;
  __panelLock?: string;
};
export function obtenerDb(): Db {
  if (!globalDb.__panelDb) {
    const destino = resolverDestino({ real: modoReal(), dir: process.env.PGLITE_DIR });
    const privado = resolverDestino({ real: true });
    if (!destino.startsWith('memory://')) {
      mkdirSync(path.dirname(destino), { recursive: true });
    }
    if (destino === privado) {
      const lock = privado + '.lock';
      tomarBloqueo(lock);
      globalDb.__panelLock = lock;
      process.once('exit', () => soltarBloqueo(lock));
    }
    try {
      globalDb.__panelPg = new PGlite(destino);
      globalDb.__panelDb = crearDbPglite(globalDb.__panelPg);
    } catch (error) {
      if (globalDb.__panelLock) {
        soltarBloqueo(globalDb.__panelLock);
      }
      delete globalDb.__panelLock;
      throw error;
    }
  }
  return globalDb.__panelDb;
}
export async function cerrarDbGlobal() {
  try {
    await globalDb.__panelPg?.close();
  } finally {
    delete globalDb.__panelPg;
    delete globalDb.__panelDb;
    if (globalDb.__panelLock) {
      soltarBloqueo(globalDb.__panelLock);
    }
    delete globalDb.__panelLock;
  }
}
