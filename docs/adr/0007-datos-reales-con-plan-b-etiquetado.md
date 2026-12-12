# ADR-0007: Datos reales como camino principal, con plan B etiquetado

- **Estado:** Aceptada
- **Fecha:** 2026-12-11
- **Origen:** Decisión del usuario («solo datos reales, aunque se vea poco, pero que haya plan B»)

## Contexto

La cuenta real del usuario tiene pocas suscripciones. Una demo con datos de ejemplo se vería más llena, pero pierde la autenticidad de «conecta tu Gmail y funciona». Una demo con datos reales se puede quedar corta o fallar en vivo (wifi, conector, formato).

## Decisión

- La demo principal usa **datos reales** del usuario.
- Existe un botón **«Cargar ejemplo»** con un usuario ficticio. Siempre muestra la etiqueta visible **«datos de ejemplo»** y `obtener_panorama` devuelve `datos: "ejemplo"`.
- Se graba un **video corto de la demo real** como respaldo.

## Alternativas consideradas

| Alternativa | Motivo de descarte |
|---|---|
| Solo datos de ejemplo | Pierde la autenticidad y el «wow» de conectar Gmail |
| Mezclar reales y de ejemplo sin etiqueta | No es honesto con los jueces |
| Solo reales sin plan B | Si algo falla en vivo no hay salida |

## Consecuencias

- La historia debe sostenerse con poco volumen: descartes visibles, un pago fallido detectado, decisiones razonadas (incluido `mantener`).
- El video de respaldo muestra datos personales reales. **Hay que difuminarlos antes de compartirlo.** Ver `docs/seguridad.md`.

## Referencias

DISENO.md §3 y §11.
