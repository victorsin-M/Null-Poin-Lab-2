# ADR-0003: Aprobar, rechazar y deshacer existen solo como controles de la interfaz

- **Estado:** Propuesta (sin objeción del usuario)
- **Fecha:** 2026-12-11
- **Origen:** Propuesta del asistente

## Contexto

Los correos son entrada no confiable y las lecturas de un panel llegan como dato no confiable. Si el panel expusiera una acción `aprobar`, un agente podría **auto-aprobar** sus propias propuestas, ya sea por error o inducido por texto malicioso dentro de un correo.

## Decisión

- **No** se registra ninguna acción MCP que apruebe, rechace o deshaga.
- `proponer_accion` solo crea acciones en estado `pendiente`.
- `reportar_resultado` solo acepta acciones ya `aprobadas`.
- Aprobar, rechazar y deshacer son endpoints internos de la interfaz que **exigen un token de sesión de UI** generado al cargar la página. Los agentes que llaman a las acciones MCP no tienen ese token.

## Alternativas consideradas

| Alternativa | Motivo de descarte |
|---|---|
| Acción `aprobar` protegida por la confirmación de Deska | Depende de un comportamiento que no está documentado |
| Sin aprobación | Contradice ADR-0004 |

## Consecuencias

- La demo exige un clic humano para lo irreversible. No hay modo desatendido para esas acciones.
- Sin autenticación de usuario (ADR-0009), el token de UI es la única barrera. Es un **riesgo residual aceptado** para 13 horas.

## Referencias

DISENO.md §6 y §9. `docs/seguridad.md`.
