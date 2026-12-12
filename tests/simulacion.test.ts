import { test, expect, vi } from 'vitest';
import { invocar } from '../lib/panel-adapter';
import { crearDbMemoria } from '../lib/store/pglite';
import { migrar } from '../lib/store/migrar';
import { cargarEjemplo, reiniciarEjemplo, ejecutarGestor } from '../lib/simulacion/agentes';
import { obtenerPanorama, fijarPresupuesto, registrarHallazgos } from '../lib/actions';
import { decidir, aprobarPresupuesto } from '../lib/ui/controles';
test('demo, aprobación, gestor, presupuesto, reimportación y protección', async () => {
  const { db, cerrar } = crearDbMemoria();
  try {
    await migrar(db);
    expect(await cargarEjemplo(db)).toMatchObject({ creado: true });
    expect(await cargarEjemplo(db)).toMatchObject({ creado: false });
    let p = await obtenerPanorama(db, {});
    expect(p.datos).toBe('ejemplo');
    const accion = p.acciones.find((a) => a.tipo === 'mantener')!;
    await decidir(db, String(accion.id), 'aprobar');
    expect(await ejecutarGestor(db, String(accion.id))).toMatchObject({
      estado: 'listo_para_confirmar',
      guia: { nombre_norm: 'spotify' },
    });
    await decidir(db, String(accion.id), 'deshacer');
    const rechazar = p.acciones.find((a) => a.tipo === 'revisar_pago')!;
    await decidir(db, String(rechazar.id), 'rechazar');
    p = await obtenerPanorama(db, {});
    expect(p.acciones.some((a) => a.id === rechazar.id && a.estado === 'rechazada')).toBe(
      true,
    );
    await decidir(db, String(rechazar.id), 'deshacer');
    await aprobarPresupuesto(db);
    await fijarPresupuesto(db, { periodo: 'mensual', monto_total: 7000 });
    p = await obtenerPanorama(db, {});
    expect(p.presupuestos).toHaveLength(2);
    const h = p.habitos[0];
    const entrada = {
      suscripciones: [],
      eventos_pago: [],
      descartes: [],
      habitos: [
        {
          comercio_norm: h.comercio_norm,
          n_eventos: 8,
          total_ventana: 1000,
          ventana_dias: 56,
          promedio_semanal: 0,
        },
      ],
    };
    await expect(registrarHallazgos(db, entrada)).rejects.toThrow('datos');
    expect(await invocar('registrar_hallazgos', entrada, db)).toMatchObject({ ok: false });
    await registrarHallazgos(db, entrada, 'ejemplo');
    expect(
      (await obtenerPanorama(db, {})).habitos.find((x) => x.comercio_norm === h.comercio_norm)
        ?.id,
    ).toBe(h.id);
    await reiniciarEjemplo(db);
    await db.query("INSERT INTO panel_meta(clave,valor) VALUES ('datos','reales')");
    await expect(reiniciarEjemplo(db)).rejects.toThrow();
    await expect(cargarEjemplo(db)).rejects.toThrow();
    expect(await invocar('obtener_panorama', {}, db)).toMatchObject({ ok: false });
    vi.stubEnv('PANEL_DATOS_REALES', '1');
    expect(await invocar('obtener_panorama', {}, db)).toMatchObject({ datos: 'reales' });
    vi.unstubAllEnvs();
  } finally {
    await cerrar();
  }
}, 30000);
