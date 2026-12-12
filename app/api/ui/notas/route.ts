import { NextResponse } from 'next/server';
import { modoReal } from '../../../../lib/config';
import { mismoOrigen, validarToken } from '../../../../lib/ui/token';
import { leerNotas } from '../../../../lib/notas/archivo';
export const dynamic = 'force-dynamic';
export async function GET(req: Request) {
  if (!modoReal()) return NextResponse.json({ ok: false }, { status: 404 });
  const url = new URL(req.url);
  const host = req.headers.get('host');
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) && (!host || host === url.host);
  const origen = req.headers.has('origin') ? mismoOrigen(req) : req.headers.get('sec-fetch-site') === 'same-origin';
  if (!local || !origen || !validarToken(req.headers.get('x-token-ui'))) return NextResponse.json({ ok: false, error: 'prohibido' }, { status: 403 });
  try { return NextResponse.json({ notas: await leerNotas() }, { headers: { 'Cache-Control': 'no-store' } }); }
  catch { return NextResponse.json({ ok: false, error: 'error' }, { status: 500, headers: { 'Cache-Control': 'no-store' } }); }
}
