import { crearServidor, CODIGOS_TLS } from '../lib/store/servidor';
import { estadoMigraciones } from '../lib/store/estado-servidor';
async function principal() {
 const servidor = crearServidor();
 try {
  await servidor.db.query('SELECT 1');
  const estado = await estadoMigraciones(servidor.db, servidor.esquema);
  console.log('tls_ok');
  console.log(estado);
 } finally { await servidor.pool.end(); }
}
principal().catch((error: unknown) => {
 const permitidos = ['postgres_modo_real', 'esquema_invalido', 'conexion_invalida', 'tls_obligatorio', 'ca_invalida', ...CODIGOS_TLS];
 console.error(error instanceof Error && permitidos.includes(error.message) ? error.message : 'error_servidor');
 process.exitCode = 1;
});
