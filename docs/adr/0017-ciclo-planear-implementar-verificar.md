# ADR-0017: Ciclo de planear, implementar y verificar

- **Estado:** Aceptada
- **Fecha:** 2026-12-11
- **Origen:** Decisión del usuario

## Contexto

Los cambios futuros necesitan planeación, implementación y revisión independientes, con evidencia y sin depender de un repositorio git.

## Decisión

La tarea coordinadora aplica el [flujo de trabajo](../flujo-de-trabajo.md): Claude Opus 5.5 con esfuerzo `xhigh` planea y verifica en modo de lectura; Codex `gpt-6.1-terra` implementa. Las tareas etiquetadas ejecutan solo su fase. La coordinadora espera los resultados finales, incluso revisiones automáticas, y repite desde la planeación hasta cumplir los criterios o encontrar un bloqueo externo real. La repetición y el tiempo transcurrido requieren replanear, no detenerse por sí solos.

## Alternativas consideradas

- Una sola tarea para todas las fases reduce la independencia de la revisión.
- Detenerse por pendientes repetidos o por tiempo deja trabajo corregible sin resolver.

## Consecuencias

El ciclo requiere agentes y cuentas disponibles en Deska; una indisponibilidad irresoluble se comunica con evidencia. ADR-0012 conserva prioridades y recortes; este ADR precisa que el tiempo por sí solo no detiene la coordinación.

## Referencias

[Flujo de trabajo](../flujo-de-trabajo.md), [ADR-0012](0012-alcance-de-13-horas-y-orden-de-recorte.md), [ADR-0005](0005-gmail-via-conector-en-claude-code.md).
