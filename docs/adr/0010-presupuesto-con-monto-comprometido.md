# ADR-0010: Presupuesto como un total menos lo comprometido

- **Estado:** Aceptada
- **Fecha:** 2026-12-11
- **Origen:** Decisión del usuario

## Contexto

La idea original era que el usuario fije un presupuesto semanal o mensual y que los gastos lo vayan bajando. Con Gmail y estado de cuenta como entradas, los gastos llegan por lotes y no gasto a gasto. Sin el chat, el presupuesto necesita una forma de reflejar lo que ya se sabe que se va a gastar.

## Decisión

Un **presupuesto único** con periodo semanal o mensual. La app muestra:

- **Comprometido** = suscripciones activas normalizadas al periodo del presupuesto + topes de hábito aprobados.
- **Disponible** = presupuesto total − comprometido.

Normalización: mensual a semanal = × 12 / 52. Anual a mensual = ÷ 12. Costo anual = mensual × 12, semanal × 52, anual × 1.

## Alternativas consideradas

| Alternativa | Motivo de descarte |
|---|---|
| Total más topes por categoría | Más pantallas y lógica; no cabe en 13 horas |
| Solo mensual | Se pierde lo semanal de la idea original |
| Presupuesto y suscripciones por separado | La app se sentiría como dos herramientas |

## Consecuencias

- El presupuesto puede quedar en negativo disponible. La interfaz lo muestra sin ocultarlo.
- Los cobros en otras monedas usan un tipo de cambio fijo configurable y se muestran como **estimado**.

## Referencias

DISENO.md §5 y §8.
