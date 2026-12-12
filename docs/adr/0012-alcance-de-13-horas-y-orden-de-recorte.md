# ADR-0012: Alcance de 13 horas y orden de recorte

- **Estado:** Aceptada
- **Fecha:** 2026-12-11
- **Origen:** Decisión del usuario (el plan pasó de 48 a 13 horas)

## Contexto

Una sola persona dispone de 13 horas. El plan de 48 horas incluía piezas que ya no caben.

## Decisión

**Orden de construcción:** acciones y cálculos, Detective sobre Gmail real, interfaz con aprobaciones, Estratega, estado de cuenta de Nu, guía del Gestor, instalación en Deska y ensayo.

**Orden de recorte si vamos tarde:**

1. Navegador del Gestor.
2. Estado de cuenta de Nu (la frecuencia se queda `declarada`, ver ADR-0006).
3. Próximos cobros.
4. El modo ejemplo se reduce a un video.

**No se recorta:** las acciones, el Detective sobre Gmail real y la aprobación en la interfaz.

**Fuera de alcance:** chat de gastos, varias cuentas, autenticación, categorías de presupuesto, notificaciones push.

## Alternativas consideradas

| Alternativa | Motivo de descarte |
|---|---|
| Mantener el alcance de 48 horas | No cabe |
| Recortar el Detective o la aprobación | Rompe el núcleo del tema del hackathon |

## Consecuencias

- Los riesgos más altos son el formato del panel y su instalación en Deska (bloque de 11 a 12 h). Hay que preguntar a los organizadores cuanto antes.

## Referencias

DISENO.md §10. `docs/plan-13h.md`.
