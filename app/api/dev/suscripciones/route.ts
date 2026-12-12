import { verificarMarca, DatosIncompatibles } from '../../../../lib/store/marca';
import { modoReal } from '../../../../lib/config';
import { origenPermitido } from '../../../../lib/ui/token';
import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { obtenerDbListo } from '../../../../lib/store/conexion';
import { guardarSuscripcion, listarSuscripciones } from '../../../../lib/store/suscripciones';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET() {
 if (process.env.HABILITAR_RUTA_PRUEBA !== '1') return new Response(null, {status: 404});
 try { const db = await obtenerDbListo(); await verificarMarca(db, modoReal()); return NextResponse.json(await listarSuscripciones(db)); }
 catch (error) { if (error instanceof DatosIncompatibles) return NextResponse.json({error:'Datos incompatibles'}, {status:409}); throw error; }
}
export async function POST(request: Request) {
 if (!origenPermitido(request)) return new Response(null, {status:403});
 if (process.env.HABILITAR_RUTA_PRUEBA !== '1') return new Response(null, {status: 404});
 let data: unknown; try { data = await request.json(); } catch { return NextResponse.json({error:'JSON inválido'}, {status:400}); }
 try { const db = await obtenerDbListo(); const marca = await verificarMarca(db, modoReal()); if (marca === 'ejemplo') throw new DatosIncompatibles(); return NextResponse.json(await guardarSuscripcion(db, data), {status:201}); }
 catch (error) { if (error instanceof DatosIncompatibles) return NextResponse.json({error:'Datos incompatibles'}, {status:409}); if (error instanceof ZodError) return NextResponse.json({error:'Entrada inválida'}, {status:400}); throw error; }
}
