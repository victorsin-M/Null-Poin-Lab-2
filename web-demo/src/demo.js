import {estadoVacio,cargarEjemplo,aplicarAccion,panorama,validar,ESQUEMAS,decidir,aprobarPresupuesto,ejecutarGestor} from './vendor/nucleo.js';
export const CLAVE = 'margen-demo:v1';
export const metas = ['emergencia','viaje','deudas','ninguna'];
export function perfilValido(p) { return p && Number.isInteger(p.monto) && p.monto >= 1000 && p.monto <= 100000 && metas.includes(p.meta); }
export function crear(perfil) {
 if (!perfilValido(perfil)) throw new Error('Perfil inválido');
 let e = cargarEjemplo(estadoVacio()).estado;
 e = aplicarAccion(e,'fijar_presupuesto',{periodo:'mensual',monto_total:perfil.monto},{ejemplo:true}).estado;
 return {perfil, estado:e};
}
export function leer(storage) {
 try { const x=JSON.parse(storage.getItem(CLAVE)); if(x && perfilValido(x.perfil) && x.estado?.datos==='ejemplo' && validar(ESQUEMAS.obtener_panorama.output,panorama(x.estado))) return x; } catch {}
 return crear({monto:6500,meta:'emergencia'});
}
export function guardar(storage, x) { try { storage.setItem(CLAVE,JSON.stringify(x)); return true; } catch { return false; } }
export function propuesta(p) {
 const monto=Math.round(p.monto * (p.meta==='deudas' ? .15 : p.meta==='ninguna' ? .05 : .1));
 const destino={emergencia:'un fondo de emergencia',viaje:'un viaje',deudas:'revisar tus deudas',ninguna:'un margen flexible'}[p.meta];
 return {monto, texto:`Explora reservar ${dinero(monto)} al mes para ${destino}. Ajusta esta referencia a tus prioridades; no garantiza ahorro.`};
}
export const dinero = n => new Intl.NumberFormat('es-MX',{style:'currency',currency:'MXN',maximumFractionDigits:0}).format(n);
export {panorama,decidir,aprobarPresupuesto,ejecutarGestor};
