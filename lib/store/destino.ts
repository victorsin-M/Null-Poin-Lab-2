import path from 'node:path';
import { realpathSync, existsSync } from 'node:fs';
export class DestinoInvalido extends Error {
  constructor() {
    super('destino');
  }
}
const igual = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
const dentro = (a: string, b: string) =>
  igual(a, b) || a.toLowerCase().startsWith(b.toLowerCase() + path.sep);
function real(ruta: string) {
  try {
    return realpathSync.native(/* turbopackIgnore: true */ ruta);
  } catch {
    return ruta;
  }
}
export function resolverDestino({
  real: esReal,
  dir,
  raiz = process.cwd(),
}: {
  real: boolean;
  dir?: string;
  raiz?: string;
}): string {
  const datos = path.resolve(/* turbopackIgnore: true */ raiz, '.data');
  const privado = path.join(datos, 'privado');
  if (!dir) {
    return esReal ? privado : path.join(datos, 'demo');
  }
  if (dir.startsWith('memory://')) {
    if (esReal) {
      throw new DestinoInvalido();
    }
    return dir;
  }
  const candidato = path.resolve(/* turbopackIgnore: true */ raiz, dir);
  const resuelto = real(candidato);
  const privadoReal = esReal && !igual(candidato, privado) ? privado : real(privado);
  if (esReal) {
    if (igual(candidato, privado) && igual(resuelto, privadoReal)) {
      return privado;
    }
    if (
      igual(path.dirname(candidato), datos) &&
      /^verificacion-[A-Za-z0-9_-]+$/.test(path.basename(candidato)) &&
      (!existsSync(candidato) ||
        (igual(path.dirname(resuelto), real(datos)) &&
          igual(path.basename(resuelto), path.basename(candidato))))
    ) {
      return candidato;
    }
    throw new DestinoInvalido();
  }
  if ([privado, privadoReal].some((p) => dentro(candidato, p) || dentro(resuelto, p))) {
    throw new DestinoInvalido();
  }
  return candidato;
}
