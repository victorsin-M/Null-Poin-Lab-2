import { expect, test } from 'vitest';
import { GET, POST } from '../app/api/dev/suscripciones/route';
test('ruta deshabilitada por defecto', async () => {
 delete process.env.HABILITAR_RUTA_PRUEBA;
 expect((await GET()).status).toBe(404);
 expect((await POST(new Request('http://localhost', {method:'POST'}))).status).toBe(404);
});
