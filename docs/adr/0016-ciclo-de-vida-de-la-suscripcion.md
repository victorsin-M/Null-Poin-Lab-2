# ADR-0016: La suscripción tiene ciclo de vida; el estado se calcula ordenando eventos por fecha

- **Estado:** Propuesta (derivada de la primera prueba del Detective)
- **Fecha:** 2026-12-11
- **Origen:** Propuesta del asistente, a partir de datos reales

## Contexto

La primera prueba de punta a punta del Detective sobre Spotify mostró que el historial **no es un cobro mensual limpio**:

- Hay pedidos de dos tipos: **mensual** («cargo mensual de MXN n») y **prepago** («Al completar tu compra, autorizas…», sin monto ni frecuencia).
- Hay varios avisos de **pago fallido**, con asuntos distintos.
- Hay avisos de **ciclo de vida**: el plan está por expirar, o ya terminó.

El agente concluyó `activa` por un pedido posterior a un fallo, pero **no ordenó los avisos de fin de plan por fecha**. Con la especificación original no había forma correcta de hacerlo. La especificación de ADR-0006 tampoco decía qué hacer con pedidos sin monto ni frecuencia.

## Decisión

1. Se añaden **eventos**: `pedido_prepago`, `vencimiento_proximo` y `plan_terminado`, además de `cargo`, `fallo` y `confirmacion_pedido`.
2. El **estado de la suscripción se calcula** ordenando sus eventos por fecha, no se decide por un solo correo:

| Último evento relevante | Estado |
|---|---|
| Pedido mensual o cargo, sin `fallo`, `vencimiento_proximo` ni `plan_terminado` posteriores | `activa` |
| `fallo` sin pedido posterior | `en_riesgo` |
| `vencimiento_proximo` sin pedido posterior | `en_riesgo` |
| `plan_terminado` sin pedido posterior | `vencida` (valor nuevo) |
| Eventos sin fecha o que se contradicen | `por_confirmar` (no se adivina) |

3. Un **pedido prepago** no crea una suscripción por sí solo. Cuenta como evidencia de que hubo un periodo pagado.
4. Se añade la acción `renovar_plan`, que el Estratega propone cuando hay `vencimiento_proximo` sin pedido posterior.
5. `mantener` solo se propone si el estado es `activa` y no hay vencimiento próximo.

## Alternativas consideradas

| Alternativa | Motivo de descarte |
|---|---|
| Decidir el estado con el último correo | Un solo correo no basta: avisos de fin de plan pueden ser posteriores |
| Tratar todo pedido como suscripción mensual | Choca con la regla «un cobro único no es suscripción» |
| Ignorar los avisos de ciclo de vida | Se perdería lo más útil: avisar de que el plan está por vencer |

## Consecuencias

- El Detective debe **fechar todos los eventos** (con `get_message` en `METADATA_ONLY`, sin leer el cuerpo). Eso aumenta el número de lecturas.
- El Estratega obtiene una decisión real y verificable para la demo: avisar de un vencimiento o un pago fallido, no solo «mantener».
- La lista de patrones de asunto de `docs/formatos-de-correo.md` debe crecer con cada servicio y sus variantes.
- **Pendiente de confirmar con el usuario:** si hoy su plan está activo y cómo paga, para validar la regla con un caso real.

## Referencias

ADR-0006, ADR-0008, `docs/formatos-de-correo.md`, DISENO.md §5 y §8.
