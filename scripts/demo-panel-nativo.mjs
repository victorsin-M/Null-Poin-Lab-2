import { crearHost } from './host-deska-simulado.mjs';
import { arrancar } from '../deska/margen/puente.js';
import { decidir, cargarEjemplo, borrarEjemplo } from '../deska/margen/nucleo.js';
import { ejecutarGestor } from '../deska/margen/gestor.js';
import directorio from '../deska/margen/directorio.js';
const host=crearHost({place:'connector'}), puente=arrancar(host);await puente.listo;
const must=(x)=>{if(!x)throw Error('Resultado inesperado');};
await puente.operarUI(cargarEjemplo);let p=await host.llamar('obtener_panorama',{});console.log(`Ejemplo: ${p.suscripciones.length} servicios, ${p.acciones.length} propuestas, ${p.datos}.`);
must((await host.llamar('fijar_presupuesto',{periodo:'mensual',monto_total:5000})).error==='conflict');console.log('Escritura sobre ejemplo: conflict.');
await puente.operarUI(borrarEjemplo);
must((await host.llamar('registrar_hallazgos',{suscripciones:[{nombre_norm:'spotify',moneda:'MXN',monto:199,frecuencia:'mensual'}],eventos_pago:[{nombre_norm:'spotify',tipo:'cargo',fecha:'2026-11-02'}],habitos:[],descartes:[]})).ok);
must((await host.llamar('fijar_presupuesto',{periodo:'mensual',monto_total:5000})).ok);
p=await host.llamar('obtener_panorama',{});must((await host.llamar('proponer_accion',{tipo:'mantener',objetivo_id:p.suscripciones[0].id,motivo_corto:'Servicio activo',ahorro_anual_estimado:0})).ok);
p=await host.llamar('obtener_panorama',{});let id=p.acciones[0].id;must((await host.llamar('reportar_resultado',{accion_id:id,estado:'ejecutada'})).error==='conflict');
try{await host.llamar('aprobar_accion',{});throw Error('Aceptó aprobación');}catch(e){if(e.message!=='invalid_args')throw e;}
must((await puente.operarUI(e=>decidir(e,id,'aprobar'))).ok);must((await puente.operarUI(e=>ejecutarGestor(e,id))).error==='conflict');console.log('Gestor simulado con datos reales: conflict.');
// Gestor real: un agente de Deska llama a reportar_resultado por MCP; el panel añade la guía del directorio.
must((await host.llamar('reportar_resultado',{accion_id:id,estado:'listo_para_confirmar',enlace_guia:'https://example.com/'})).error==='invalid');must((await host.llamar('reportar_resultado',{accion_id:id,estado:'listo_para_confirmar'})).ok);
p=await host.llamar('obtener_panorama',{});must(p.acciones[0].estado==='listo_para_confirmar'&&p.acciones[0].enlace_guia===directorio.find(x=>x.nombre_norm==='spotify').enlace_guia&&p.registro[0].agente==='gestor'&&!p.registro[0].mensaje_corto.includes('[simulado]'));console.log(`Gestor por MCP: ${p.acciones[0].estado}, guía ${p.acciones[0].enlace_guia} (texto).`);console.log(`Flujo: ${p.suscripciones.length} servicio, propuesta ${p.acciones[0].estado}; disponible ${p.presupuesto.disponible>=300?'cubre':'no cubre'} $300.`);console.log('Aprobación desde agente: rechazada. Demo completada.');
