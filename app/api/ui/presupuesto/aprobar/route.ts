import { ejecutar } from '../../../../../lib/ui/ruta';
import { aprobarPresupuesto } from '../../../../../lib/ui/controles';
export async function POST(req: Request) {
  return ejecutar(req, aprobarPresupuesto);
}
