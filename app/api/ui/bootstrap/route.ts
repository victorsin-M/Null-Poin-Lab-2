import { modoReal } from '../../../../lib/config';
import { ejecutar } from '../../../../lib/ui/ruta';
import { Conflicto } from '../../../../lib/ui/controles';
import { cargarEjemplo } from '../../../../lib/simulacion/agentes';
export async function POST(req: Request) {
  return ejecutar(req, async (db) => {
    try {
      if (modoReal()) {
        return { ok: true, creado: false, modo: 'real' };
      }
      return { ...(await cargarEjemplo(db)), modo: modoReal() ? 'real' : 'demo' };
    } catch (e) {
      if (e instanceof Conflicto) {
        return { ok: true, creado: false, modo: modoReal() ? 'real' : 'demo' };
      }
      throw e;
    }
  });
}
