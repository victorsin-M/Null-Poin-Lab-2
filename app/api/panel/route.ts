import { NextResponse } from 'next/server';
import { manifiesto } from '../../../lib/panel-adapter/index';
export async function GET() { return NextResponse.json({acciones:manifiesto}); }
