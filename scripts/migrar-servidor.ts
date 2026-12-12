import { crearServidor, CODIGOS_TLS } from '../lib/store/servidor';
import { migrarServidor } from '../lib/store/migrar-servidor';
async function principal() {
 if (process.env.PANEL_DATOS_REALES === '1') throw new Error('postgres_modo_real');
 const servidor = crearServidor();
 try {
  if (process.argv.length !== 4 || process.argv[2] !== '--confirmar') throw new Error('confirmacion_invalida');
  await migrarServidor(servidor, process.argv[3]);
  console.log('migrado');
 } finally { await servidor.pool.end(); }
}
principal().catch((error: unknown) => {
 const permitidos = ['confirmacion_invalida', 'esquema_ocupado', 'postgres_modo_real', 'esquema_invalido', 'conexion_invalida', 'tls_obligatorio', 'ca_invalida', ...CODIGOS_TLS];
 console.error(error instanceof Error && permitidos.includes(error.message) ? error.message : 'error_servidor');
 process.exitCode = 1;
});
