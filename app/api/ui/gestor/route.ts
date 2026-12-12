import { ejecutar } from '../../../../lib/ui/ruta';
import { ejecutarGestor } from '../../../../lib/simulacion/agentes';
import { z } from 'zod';
export async function POST(req: Request) {
  return ejecutar(req, async (db) => {
    const entrada = z.strictObject({ accion_id: z.uuid() }).parse(await req.json());
    return ejecutarGestor(db, entrada.accion_id);
  });
}
