import { origenPermitido } from '../../../../lib/ui/token';
import { NextResponse } from 'next/server';
import { invocar } from '../../../../lib/panel-adapter/index';
export async function POST(req: Request, context: { params: Promise<{ accion: string }> }) {
  if (!origenPermitido(req)) {
    return new Response(null, { status: 403 });
  }
  try {
    const { accion } = await context.params;
    const resultado = await invocar(accion, await req.json());
    return NextResponse.json(resultado);
  } catch {
    return NextResponse.json({ ok: false, error: 'entrada_invalida' }, { status: 400 });
  }
}
