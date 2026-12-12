import directorio from './directorio.js';
import { aplicarAccion, ejecutarGestor as gestorSimulado, validar, ESQUEMAS } from './nucleo.js';

// Reglas del Gestor del panel nativo. nucleo.js es copia literal de web-demo/src/vendor/nucleo.js, por eso no se cambia aquí.
const fallo = (estado, error) => ({ estado, respuesta: { ok: false, error } });

// Guía del directorio para el servicio objetivo de la acción; los hábitos no tienen guía.
export function guiaDe(e, a) {
 const nombre = e.suscripciones.find(s => s.id === a?.objetivo_id)?.nombre_norm;
 return nombre ? directorio.find(x => x.nombre_norm === nombre) : undefined;
}

// Igual que aplicarAccion, salvo reportar_resultado: la guía sale del directorio, un enlace distinto es invalid
// y listo_para_confirmar sin guía es not_found. Ningún fallo cambia el estado.
export function aplicarAccionPanel(original, nombre, entrada, ctx = {}) {
 if (nombre !== 'reportar_resultado') return aplicarAccion(original, nombre, entrada, ctx);
 if (!validar(ESQUEMAS.reportar_resultado.input, entrada)) return fallo(original, 'invalid');
 const { enlace_guia, ...base } = entrada;
 const r = aplicarAccion(original, nombre, base, ctx);
 if (!r.respuesta.ok) return r;
 const guia = guiaDe(original, original.acciones.find(x => x.id === base.accion_id));
 if (base.estado === 'listo_para_confirmar' && !guia) return fallo(original, 'not_found');
 if (enlace_guia !== undefined && enlace_guia !== guia?.enlace_guia) return fallo(original, 'invalid');
 const a = r.estado.acciones.find(x => x.id === base.accion_id);
 if (base.estado === 'listo_para_confirmar' || enlace_guia !== undefined) a.enlace_guia = guia.enlace_guia;
 r.estado.registro[r.estado.registro.length - 1] = { agente: 'gestor', mensaje_corto: base.estado === 'listo_para_confirmar' ? 'Preparé la guía para que confirmes la acción.' : 'Registré el resultado de la acción.' };
 return r;
}

// Gestor simulado: solo con datos de ejemplo. Con datos reales el Gestor es un agente de Deska que usa reportar_resultado.
export function ejecutarGestor(e, id) {
 if (e.datos !== 'ejemplo') return fallo(e, 'conflict');
 const r = gestorSimulado(e, id);
 if (r.respuesta.ok) r.estado.registro.splice(-2, 1);
 return r;
}
