# ADR-0013: Sin chat; la interfaz es un registro de acciones de los agentes

- **Estado:** Aceptada
- **Fecha:** 2026-12-11
- **Origen:** Decisión del usuario (el tema pide «no otro chat»)

## Contexto

El usuario aclaró que el producto debe ser un agente activo que decida de verdad, no un chat donde la persona tenga que decidir. Antes se había considerado un chat secundario para registrar gastos del día a día («pagué un pastel»).

## Decisión

- **No hay chat.** El chat de gastos queda fuera de alcance.
- La interfaz principal es un **registro de lo que los agentes ya hicieron** («Revisé N correos, descarté M», «Propongo mantener Spotify porque…»), con botones de **aprobar, rechazar y deshacer**.
- Una tarjeta de presupuesto muestra total, comprometido y disponible.

## Alternativas consideradas

| Alternativa | Motivo de descarte |
|---|---|
| Chat secundario | Contradice el tema y gasta horas |
| Panel de gráficas sin agentes | No es «un agente que hace el trabajo» |

## Consecuencias

- Los gastos en efectivo o del día a día **no se registran**. Solo se ven los que dejan rastro en Gmail o en el estado de cuenta. Es una limitación que debe decirse con honestidad en el pitch.
- Los usuarios de Deska pueden preguntarle a otro agente por el presupuesto mediante `obtener_panorama`.

## Referencias

DISENO.md §1 y §11.
