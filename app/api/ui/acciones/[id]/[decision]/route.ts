import { ejecutar } from '../../../../../../lib/ui/ruta';
import { decidir } from '../../../../../../lib/ui/controles';
export async function POST(
  req: Request,
  ctx: { params: Promise<{ id: string; decision: string }> },
) {
  const { id, decision } = await ctx.params;
  return ejecutar(req, (db) => decidir(db, id, decision));
}
