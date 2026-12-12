import { modoReal } from '../config';
import { reportarResultado } from '../actions';
import type { Db } from '../store/db';
import {
  registrarHallazgos,
  fijarPresupuesto,
  obtenerPanorama,
  proponerAccion,
} from '../actions';
import { agregarRegistro, incrementarRevision } from '../actions';
import { reglas } from '../estratega/reglas';
import directorio from '../gestor/directorio.json';
import { Conflicto } from '../ui/controles';
const hallazgos = {
  suscripciones: [
    {
      nombre_norm: 'spotify',
      plan: 'Familiar',
      monto: 199,
      moneda: 'MXN',
      frecuencia: 'mensual',
      origen_frecuencia: 'declarada',
      evidencia: [],
    },
    {
      nombre_norm: 'netflix',
      plan: 'Estándar',
      monto: 249,
      moneda: 'MXN',
      frecuencia: 'mensual',
      origen_frecuencia: 'declarada',
      evidencia: [],
    },
    {
      nombre_norm: 'disney',
      plan: 'Anual',
      monto: 1599,
      moneda: 'MXN',
      frecuencia: 'anual',
      origen_frecuencia: 'declarada',
      evidencia: [],
    },
    {
      nombre_norm: 'youtube',
      plan: 'Individual',
      monto: 139,
      moneda: 'MXN',
      frecuencia: 'mensual',
      origen_frecuencia: 'declarada',
      evidencia: [],
    },
  ],
  eventos_pago: [
    { nombre_norm: 'spotify', tipo: 'cargo', fecha: '2026-11-02' },
    { nombre_norm: 'netflix', tipo: 'fallo', fecha: '2026-12-01' },
    { nombre_norm: 'disney', tipo: 'vencimiento_proximo', fecha: '2026-12-05' },
    { nombre_norm: 'youtube', tipo: 'cargo', fecha: '2026-11-15' },
  ],
  habitos: [
    {
      comercio_norm: 'café aurora',
      categoria: 'Cafeterías',
      n_eventos: 18,
      total_ventana: 3200,
      ventana_dias: 56,
      promedio_semanal: 400,
    },
    {
      comercio_norm: 'mercado verde',
      categoria: 'Supermercado',
      n_eventos: 12,
      total_ventana: 6400,
      ventana_dias: 56,
      promedio_semanal: 800,
    },
    {
      comercio_norm: 'viajes ocasionales',
      categoria: 'Transporte',
      n_eventos: 3,
      total_ventana: 550,
      ventana_dias: 270,
      promedio_semanal: 0,
    },
  ],
  descartes: [{ comercio_norm: 'tienda ficticia', motivo_codigo: 'marketing', n_correos: 70 }],
  cobertura: {
    unidad: 'hilos',
    revisados: 84,
    ventana_dias: 270,
    descartados: 70,
    sin_clasificar: 4,
  },
};
export async function cargarEjemplo(db: Db) {
  if (modoReal()) {
    throw new Conflicto();
  }
  return db.transaction(async (tx) => {
    const meta = await tx.query<{ valor: string }>(
      "SELECT valor FROM panel_meta WHERE clave='datos' FOR UPDATE",
    );
    if (meta.rows[0]?.valor === 'ejemplo') {
      return { ok: true, creado: false };
    }
    if (meta.rows.length) {
      throw new Conflicto();
    }
    for (const tabla of [
      'suscripciones',
      'eventos_pago',
      'habitos',
      'descartes',
      'presupuesto',
      'acciones',
      'registro',
    ]) {
      if ((await tx.query(`SELECT 1 FROM ${tabla} LIMIT 1`)).rows.length) {
        throw new Conflicto();
      }
    }
    await tx.query("INSERT INTO panel_meta(clave,valor) VALUES('datos','ejemplo')");
    const aislada: Db = { ...tx, transaction: (fn) => fn(tx) };
    await registrarHallazgos(aislada, hallazgos, 'ejemplo');
    await fijarPresupuesto(aislada, { periodo: 'mensual', monto_total: 6500 });
    const p = await obtenerPanorama(aislada, {});
    const resultado = reglas(p);
    for (const accion of resultado.propuestas) {
      await proponerAccion(aislada, accion);
    }
    await tx.query(
      "UPDATE registro SET mensaje_corto='[simulado] ' || mensaje_corto WHERE mensaje_corto NOT LIKE '[simulado] %'",
    );
    await agregarRegistro(tx, 'detective', '[simulado] Analicé datos de ejemplo.');
    await agregarRegistro(tx, 'estratega', '[simulado] Preparé propuestas para revisar.');
    for (const nombre of resultado.noHabitos) {
      await agregarRegistro(
        tx,
        'estratega',
        `[simulado] ${nombre.slice(0, 90)}: no es hábito.`,
      );
    }
    await incrementarRevision(tx);
    return { ok: true, creado: true };
  });
}
export async function reiniciarEjemplo(db: Db) {
  if (modoReal()) {
    throw new Conflicto();
  }
  return db.transaction(async (tx) => {
    const meta = await tx.query<{ valor: string }>(
      "SELECT valor FROM panel_meta WHERE clave='datos' FOR UPDATE",
    );
    if (meta.rows[0]?.valor !== 'ejemplo') {
      throw new Conflicto();
    }
    for (const t of [
      'registro',
      'acciones',
      'eventos_pago',
      'suscripciones',
      'habitos',
      'descartes',
      'presupuesto',
    ]) {
      await tx.query(`DELETE FROM ${t}`);
    }
    await tx.query("DELETE FROM panel_meta WHERE clave='datos'");
    await incrementarRevision(tx);
    return { ok: true };
  });
}
export async function ejecutarGestor(db: Db, id: string) {
  const p = await obtenerPanorama(db, {});
  const a = p.acciones.find((x) => x.id === id && x.estado === 'aprobada');
  if (!a) {
    throw new Conflicto();
  }
  const s = p.suscripciones.find((x) => x.id === a.objetivo_id);
  const guia = s ? directorio.find((d) => d.nombre_norm === s.nombre_norm) : undefined;
  const estado = guia ? 'listo_para_confirmar' : 'ejecutada';
  await reportarResultado(
    db,
    { accion_id: id, estado, ...(guia ? { enlace_guia: guia.enlace_guia } : {}) },
    true,
  );
  await db.transaction(async (tx) => {
    await agregarRegistro(tx, 'gestor', '[simulado] Preparé el resultado para revisión.', id);
    await incrementarRevision(tx);
  });
  return { ok: true, estado, guia: guia ?? null };
}
