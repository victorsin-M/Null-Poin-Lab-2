import { test, expect } from 'vitest';
import { reglas } from '../lib/estratega/reglas';
test('viajes esporádicos no generan topes ni cancelaciones', () => {
  const r = reglas({
    suscripciones: [],
    eventos_pago: [],
    habitos: [
      {
        id: 'a',
        comercio_norm: 'viajes',
        n_eventos: 3,
        ventana_dias: 405,
        promedio_semanal: 200,
      },
    ],
  });
  expect(r.noHabitos).toEqual(['viajes']);
  expect(r.propuestas).toEqual([]);
});

import { crearDbMemoria } from '../lib/store/pglite';
import { migrar } from '../lib/store/migrar';
import { registrarHallazgos, obtenerPanorama } from '../lib/actions';

test('eventos recientes conservan fecha y prioridad en distintas zonas', async () => {
  const zona = process.env.TZ;
  const { db, cerrar } = crearDbMemoria();
  try {
    await migrar(db);
    await registrarHallazgos(db, {
      suscripciones: ['renovar', 'revisar', 'mantener'].map((nombre_norm) => ({
        nombre_norm,
        evidencia: [],
      })),
      eventos_pago: [
        ...['renovar', 'revisar', 'mantener'].map((nombre_norm) => ({
          nombre_norm,
          tipo: 'fallo',
          fecha: '2026-01-01',
        })),
        { nombre_norm: 'renovar', tipo: 'vencimiento_proximo', fecha: '2026-02-01' },
        { nombre_norm: 'revisar', tipo: 'fallo', fecha: '2026-02-01' },
        { nombre_norm: 'mantener', tipo: 'cargo', fecha: '2026-02-01' },
      ],
      habitos: [],
      descartes: [],
    });
    for (const tz of ['UTC', 'America/Mexico_City', 'Asia/Tokyo']) {
      process.env.TZ = tz;
      const p = await obtenerPanorama(db, {});
      expect(p.eventos_pago.every((e) => typeof e.fecha === 'string')).toBe(true);
      expect(
        reglas(p)
          .propuestas.map((x) => x.tipo)
          .sort(),
      ).toEqual(['mantener', 'renovar_plan', 'revisar_pago']);
    }
  } finally {
    if (zona === undefined) {
      delete process.env.TZ;
    } else {
      process.env.TZ = zona;
    }
    await cerrar();
  }
}, 30000);
