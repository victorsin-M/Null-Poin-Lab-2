import { NextResponse } from 'next/server';
import { emitirToken, mismoOrigen } from '../../../../lib/ui/token';
export async function GET(req: Request) {
  if (
    !mismoOrigen(req) &&
    !(req.headers.get('sec-fetch-site') === 'same-origin' && !req.headers.has('origin'))
  ) {
    return NextResponse.json({ ok: false, error: 'prohibido' }, { status: 403 });
  }
  try {
    return NextResponse.json(
      { token: emitirToken() },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch {
    return NextResponse.json({ ok: false, error: 'configuracion' }, { status: 503 });
  }
}
