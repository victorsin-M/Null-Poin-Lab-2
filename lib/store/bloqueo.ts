import { openSync, writeFileSync, closeSync, readFileSync, unlinkSync } from 'node:fs';
export function tomarBloqueo(ruta: string): void {
  for (;;) {
    try {
      const fd = openSync(ruta, 'wx');
      try {
        writeFileSync(fd, String(process.pid));
      } finally {
        closeSync(fd);
      }
      return;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') {
        throw error;
      }
      let contenido: string;
      try {
        contenido = readFileSync(ruta, 'utf8');
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code === 'ENOENT') {
          continue;
        }
        throw e;
      }
      const pid = Number(contenido.trim());
      if (pid === process.pid) {
        return;
      }
      if (Number.isSafeInteger(pid) && pid > 0) {
        try {
          process.kill(pid, 0);
          throw new Error('en_uso');
        } catch (e) {
          if (
            (e as Error).message === 'en_uso' ||
            (e as NodeJS.ErrnoException).code === 'EPERM'
          ) {
            throw new Error('en_uso');
          }
          if ((e as NodeJS.ErrnoException).code !== 'ESRCH') {
            throw e;
          }
        }
      }
      try {
        unlinkSync(ruta);
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code !== 'ENOENT') {
          throw e;
        }
      }
    }
  }
}
export function soltarBloqueo(ruta: string): void {
  try {
    if (readFileSync(ruta, 'utf8').trim() === String(process.pid)) {
      unlinkSync(ruta);
    }
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'ENOENT') {
      throw e;
    }
  }
}
