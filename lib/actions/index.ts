import { leerMarca } from '../store/marca.ts';
import type { Db, Ejecutor } from '../store/db.ts';
import { guardarSuscripcion } from '../store/suscripciones.ts';
import { calcularEstado } from '../finanzas/estado.ts';
import { calcularPresupuesto } from '../finanzas/calculos.ts';
import directorio from '../gestor/directorio.json' with { type: 'json' };
import { TIPO_CAMBIO_USD } from '../config.ts';
import { obtenerPanoramaSchema, registrarHallazgosSchema, fijarPresupuestoSchema, proponerAccionSchema, reportarResultadoSchema } from './contrato.ts';

export async function incrementarRevision(tx: Ejecutor) { const r=await tx.query<{valor:string}>("INSERT INTO panel_meta (clave,valor) VALUES ('revision','1') ON CONFLICT (clave) DO UPDATE SET valor=(panel_meta.valor::int+1)::text RETURNING valor"); return Number(r.rows[0].valor); }
export async function agregarRegistro(tx: Ejecutor, agente: 'detective'|'estratega'|'gestor', mensaje:string, accionId?:string) { await tx.query('INSERT INTO registro (agente,mensaje_corto,accion_id) VALUES ($1,$2,$3)',[agente,mensaje,accionId ?? null]); }
export async function registrarHallazgos(
  db: Db,
  entrada: unknown,
  origen?: 'reales' | 'ejemplo',
) {
  const datos = registrarHallazgosSchema.parse(entrada);
  return db.transaction(async (tx) => {
    const marca = await leerMarca(tx);
    if (marca === 'ejemplo' && origen !== 'ejemplo') {
      throw new Error('datos');
    }
    if (origen === 'ejemplo' && marca !== null && marca !== 'ejemplo') {
      throw new Error('datos');
    }
    for (const s of datos.suscripciones) {
      await guardarSuscripcion(tx, { ...s, estado: 'por_confirmar' });
    }
    for (const e of datos.eventos_pago) {
      const encontrados = await tx.query<{ id: string }>(
        'SELECT id FROM suscripciones WHERE nombre_norm=$1',
        [e.nombre_norm],
      );
      if (encontrados.rows.length !== 1) {
        throw new Error('eventos_pago.nombre_norm');
      }
      const id = encontrados.rows[0].id;
      await tx.query(
        `
      INSERT INTO eventos_pago (suscripcion_id,tipo,fecha,monto,moneda) SELECT
      $1,$2,$3,$4,$5 WHERE NOT EXISTS (SELECT 1 FROM eventos_pago WHERE suscripcion_id=$1
      AND tipo=$2 AND fecha IS NOT DISTINCT FROM $3::date)
    `,
        [id, e.tipo, e.fecha, e.monto ?? null, e.moneda ?? null],
      );
    }
    const nombres = new Set([
      ...datos.suscripciones.map((s) => s.nombre_norm),
      ...datos.eventos_pago.map((e) => e.nombre_norm),
    ]);
    for (const nombre of nombres) {
      const subs = await tx.query<{ id: string }>(
        'SELECT id FROM suscripciones WHERE nombre_norm=$1',
        [nombre],
      );
      for (const sub of subs.rows) {
        const ev = await tx.query<{
          tipo: Parameters<typeof calcularEstado>[0][number]['tipo'];
          fecha: string | null;
        }>('SELECT tipo, fecha::text AS fecha FROM eventos_pago WHERE suscripcion_id=$1', [
          sub.id,
        ]);
        await tx.query('UPDATE suscripciones SET estado=$1 WHERE id=$2', [
          calcularEstado(ev.rows),
          sub.id,
        ]);
      }
    }
    for (const h of datos.habitos) {
      const valores = [
        h.comercio_norm,
        h.categoria ?? null,
        h.n_eventos,
        h.total_ventana,
        h.ventana_dias,
        (h.total_ventana * 7) / h.ventana_dias,
      ];
      const actualizados = await tx.query(
        `
      UPDATE habitos SET
      categoria=$2,n_eventos=$3,total_ventana=$4,ventana_dias=$5,promedio_semanal=$6 WHERE
      comercio_norm=$1 RETURNING id
    `,
        valores,
      );
      if (!actualizados.rows.length) {
        await tx.query(
          `
      INSERT INTO habitos
      (comercio_norm,categoria,n_eventos,total_ventana,ventana_dias,promedio_semanal) VALUES
      ($1,$2,$3,$4,$5,$6)
    `,
          valores,
        );
      }
    }
    for (const d of datos.descartes) {
      await tx.query('DELETE FROM descartes WHERE comercio_norm=$1 AND motivo_codigo=$2', [
        d.comercio_norm,
        d.motivo_codigo,
      ]);
      await tx.query(
        'INSERT INTO descartes (comercio_norm,motivo_codigo,n_correos) VALUES ($1,$2,$3)',
        [d.comercio_norm, d.motivo_codigo, d.n_correos],
      );
    }
    if (datos.cobertura) {
      const c = datos.cobertura;
      await agregarRegistro(
        tx,
        'detective',
        `Revisé ${c.revisados} ${c.unidad} en ${c.ventana_dias} días; ${c.descartados} descartados, ${c.sin_clasificar} sin clasificar`,
      );
    }
    if (origen) {
      await tx.query(
        `
      INSERT INTO panel_meta (clave,valor) VALUES ('datos',$1) ON CONFLICT (clave) DO UPDATE
      SET valor=EXCLUDED.valor
    `,
        [origen],
      );
    }
    return { revision: await incrementarRevision(tx) };
  });
}
export async function fijarPresupuesto(db:Db, entrada:unknown) { const d=fijarPresupuestoSchema.parse(entrada); return db.transaction(async tx=>{await tx.query("DELETE FROM presupuesto WHERE estado='propuesto'");await tx.query("INSERT INTO presupuesto (periodo,monto_total,moneda) VALUES ($1,$2,'MXN')",[d.periodo,d.monto_total]);await agregarRegistro(tx,'estratega','Propuse un presupuesto.');return {revision:await incrementarRevision(tx)};}); }
export async function proponerAccion(db:Db, entrada:unknown) { const d=proponerAccionSchema.parse(entrada); return db.transaction(async tx=>{const objetivo=d.tipo==='poner_tope'?'habito':'suscripcion';const tabla=objetivo==='habito'?'habitos':'suscripciones';if(!(await tx.query(`SELECT id FROM ${tabla} WHERE id=$1`,[d.objetivo_id])).rows.length)throw new Error('objetivo_id'); await tx.query("INSERT INTO acciones (tipo,objetivo_tipo,objetivo_id,motivo_corto,ahorro_anual_estimado,estado,propuesto_por) VALUES ($1,$2,$3,$4,$5,'pendiente','estratega')",[d.tipo,objetivo,d.objetivo_id,d.motivo_corto,d.ahorro_anual_estimado]);await agregarRegistro(tx,'estratega','Propuse una acción.');return {revision:await incrementarRevision(tx)};}); }
export async function reportarResultado(db:Db,entrada:unknown, simulado=false) { const d=reportarResultadoSchema.parse(entrada);return db.transaction(async tx=>{if(d.enlace_guia) { const objetivo=await tx.query<{nombre_norm:string}>("SELECT s.nombre_norm FROM acciones a JOIN suscripciones s ON s.id=a.objetivo_id WHERE a.id=$1 AND a.objetivo_tipo='suscripcion'",[d.accion_id]); if(!directorio.some(x=>x.nombre_norm===objetivo.rows[0]?.nombre_norm && x.enlace_guia===d.enlace_guia)) throw new Error('enlace_guia'); } const r=await tx.query("UPDATE acciones SET estado=$1,resuelto_en=now() WHERE id=$2 AND estado='aprobada' RETURNING id",[d.estado,d.accion_id]);if(!r.rows.length)throw new Error('accion_id');await agregarRegistro(tx,'gestor',`${simulado ? '[simulado] ' : ''}Registré el resultado de la acción.`,d.accion_id);return {revision:await incrementarRevision(tx)};}); }
export async function obtenerPanorama(db:Db,entrada:unknown) { obtenerPanoramaSchema.parse(entrada); const [subs,eventos,habitos,descartes,presupuestos,acciones,registro,meta,coberturaRegistro]=await Promise.all([db.query('SELECT id,nombre_norm,plan,monto,moneda,frecuencia,origen_frecuencia,proximo_cobro::text AS proximo_cobro,estado,confianza,creado_en FROM suscripciones ORDER BY creado_en'),db.query('SELECT id,suscripcion_id,tipo,monto,moneda,fecha::text AS fecha FROM eventos_pago'),db.query('SELECT * FROM habitos'),db.query('SELECT * FROM descartes'),db.query('SELECT * FROM presupuesto'),db.query("SELECT * FROM acciones WHERE estado IN ('pendiente','aprobada','listo_para_confirmar','ejecutada','rechazada')"),db.query('SELECT * FROM registro ORDER BY creado_en DESC LIMIT 20'),db.query<{clave:string;valor:string}>('SELECT clave,valor FROM panel_meta'),db.query<{mensaje_corto:string}>("SELECT mensaje_corto FROM registro WHERE agente='detective' AND (mensaje_corto LIKE 'Revis%' OR mensaje_corto LIKE '[simulado] Revis%') ORDER BY creado_en DESC LIMIT 1")]);
 const convertir=(rows:Record<string,unknown>[],campos:string[])=>rows.map(row=>{const x={...row};for(const c of campos)if(x[c]!=null)x[c]=Number(x[c]);return x});
 const ss=convertir(subs.rows,['monto','confianza']);const hs=convertir(habitos.rows,['total_ventana','promedio_semanal']);const ps=convertir(presupuestos.rows,['monto_total']);const as=convertir(acciones.rows,['ahorro_anual_estimado']);const topes=as.filter((a,i)=>a.tipo==='poner_tope' && !as.slice(0,i).some(b=>b.tipo==='poner_tope' && b.objetivo_id===a.objetivo_id && ['aprobada','ejecutada'].includes(String(b.estado)) && ['aprobada','ejecutada'].includes(String(a.estado)))).map(a=>({...a,promedio_semanal:hs.find(h=>h.id===a.objetivo_id)?.promedio_semanal??0}));
 const linea=coberturaRegistro.rows[0]?.mensaje_corto.replace(/^\[simulado\] /, ''); const c=linea?.match(/^Revis\u00e9 (\d+) (hilos|mensajes) en (\d+) d\u00edas; (\d+) descartados, (\d+) sin clasificar$/); const cobertura=c?{unidad:c[2],revisados:Number(c[1]),ventana_dias:Number(c[3]),descartados:Number(c[4]),sin_clasificar:Number(c[5])}:null;
 return {presupuestos:ps,cobertura,suscripciones:ss,eventos_pago:convertir(eventos.rows,['monto']),habitos:hs,descartes:descartes.rows,presupuesto:calcularPresupuesto(ps as never,ss as never,topes as never,TIPO_CAMBIO_USD),acciones:as,registro:registro.rows,datos:meta.rows.find(m=>m.clave==='datos')?.valor ?? null,revision:Number(meta.rows.find(m=>m.clave==='revision')?.valor ?? 0)};
}
