# ADR-0009: Next.js + Supabase, con usuario único y sin autenticación (atajo de 13 horas)

- **Estado:** Aceptada (stack) / Propuesta (sin autenticación)
- **Fecha:** 2026-12-11
- **Origen:** El stack lo eligió el usuario. El atajo de seguridad lo propone el asistente

## Contexto

Es una sola persona con 13 horas. El usuario eligió Next.js + Supabase antes de que el diseño cambiara hacia un panel de Deska. Con ese cambio, ya no hace falta nuestro propio OAuth de Google ni llamadas a un LLM desde el servidor.

## Decisión

- **Next.js** para la interfaz y las rutas de acciones.
- **Supabase (Postgres)** para el estado.
- **Un único usuario fijo.** Sin pantalla de inicio de sesión. Sin Row Level Security.
- La clave de servicio de Supabase vive **solo en el servidor** y nunca se envía al navegador.

## Alternativas consideradas

| Alternativa | Motivo de descarte |
|---|---|
| Estado en `localStorage` del panel | Las acciones llamadas por agentes necesitan alcanzar el mismo estado que la página. No se sabe cómo se registran las acciones (ADR-0014) |
| Archivo JSON local | No sirve si el panel se despliega |
| Supabase Auth con Google | Añade horas que no hay |

## Consecuencias

- **Atajo declarado:** cualquiera con acceso a la URL ve y modifica el estado de ese usuario. No es apto para producción. Debe decirse en el pitch.
- Si el formato de panel resulta ser una página sin servidor, el almacenamiento puede cambiar a IndexedDB detrás de la misma capa de almacenamiento. La capa está aislada para esto.

## Referencias

DISENO.md §4. ADR-0003 y ADR-0014.
