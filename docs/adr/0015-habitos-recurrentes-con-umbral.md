# ADR-0015: Detectar hábitos de gasto recurrentes además de suscripciones, con umbral

- **Estado:** Aceptada (con la premisa original corregida)
- **Fecha:** 2026-12-11
- **Origen:** Decisión del usuario

## Contexto

Con solo una suscripción real, se decidió ampliar al Detective para encontrar también **hábitos de gasto recurrentes** como Uber, y que el Estratega proponga topes. La premisa inicial era que Uber tenía unos 14 recibos de viaje. **Era errónea:** casi todos esos correos eran promociones. Los recibos reales de viaje son pocos (estimación: unos 6 desde noviembre de 2025).

## Decisión

- El Detective registra **hábitos** con comercio normalizado, número de eventos, total en la ventana y promedio semanal.
- Solo cuentan correos de recibo reales (por ejemplo, el remitente de recibos y el asunto de viaje), nunca promociones.
- El Estratega propone `poner_tope` **solo si** el promedio semanal supera un umbral configurable. Con pocos eventos registra «no es hábito» y **no propone nada**.
- Un tope propuesto = promedio de las últimas 8 semanas menos 10 %.

## Alternativas consideradas

| Alternativa | Motivo de descarte |
|---|---|
| Solo suscripciones | La demo mostraría una sola suscripción |
| Proponer siempre un tope | Con 6 viajes en 13 meses sería un consejo vacío y poco honesto |

## Consecuencias

- Con datos solo de Gmail, el hábito de Uber es débil. El valor real depende del estado de cuenta de Nu (ADR-0006, ADR-0012).
- Se registra y se muestra cuando el agente decide que algo **no** es un hábito.

## Referencias

DISENO.md §3 y §8. `docs/formatos-de-correo.md`.
