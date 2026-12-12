# ADR-0006: La frecuencia de una suscripción puede ser declarada u observada

- **Estado:** Propuesta (derivada de los datos reales)
- **Fecha:** 2026-12-11
- **Origen:** Propuesta del asistente

## Contexto

El plan original era detectar recurrencia por intervalos entre cobros (semanal 7 ± 1 días, mensual 28 a 31, anual 360 a 370). Los datos reales muestran que **Spotify no envía un recibo por cada cobro mensual**. Solo hay una confirmación de pedido que dice «cargo mensual de MXN …». Por intervalos de correos no se puede inferir nada.

## Decisión

Cada suscripción guarda el **origen** de su frecuencia:

- `declarada`: el texto de un correo la afirma («cargo mensual», «anual»). Confianza media.
- `observada`: se deduce de al menos 2 cobros con intervalo regular y monto estable (± 10 %) en un estado de cuenta. Confianza alta.

Una frecuencia `declarada` puede promoverse a `observada` cuando el estado de cuenta de Nu la confirma. Si la frecuencia no se puede determinar, queda `desconocida` y la suscripción pasa a `por_confirmar`.

## Alternativas consideradas

| Alternativa | Motivo de descarte |
|---|---|
| Solo intervalos observados | Con Gmail solo, Spotify no se detectaría nunca |
| Aceptar siempre lo declarado | Un texto promocional podría contar como suscripción |

## Consecuencias

- El Detective debe extraer la cadencia del texto, no solo fechas y montos.
- El estado de cuenta de Nu pasa de «agradable» a **fuente de confirmación**. Si se corta por tiempo, la confianza se queda en media.
- El esquema incluye `origen_frecuencia` y `confianza`.

## Referencias

DISENO.md §3 y §5. `docs/formatos-de-correo.md`.
