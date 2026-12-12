import { ejecutar } from '../../../../lib/ui/ruta';
import { cargarEjemplo, reiniciarEjemplo } from '../../../../lib/simulacion/agentes';
export async function POST(req: Request) {
  return ejecutar(req, cargarEjemplo, { soloDemo: true });
}
export async function DELETE(req: Request) {
  return ejecutar(req, reiniciarEjemplo, { soloDemo: true });
}
