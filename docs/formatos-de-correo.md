# Formatos de correo observados y reglas de extracción

Resultado de lecturas mínimas de la cuenta real del usuario (no se incluyen valores personales). Este documento es la especificación que usa el Detective.

## Búsquedas permitidas (lista blanca)

- Ventana: últimos 13 meses.
- Máximo 200 mensajes revisados por auditoría.
- Remitentes y asuntos conocidos de la tabla de abajo. **Nunca** una búsqueda abierta de todo el correo.
- Se pueden usar vistas de solo ids o de metadatos para contar. Solo se abre el cuerpo de mensajes candidatos.

## Tabla de formatos

| Clave | Remitente | Asunto (patrón) | Qué es | Acción del Detective |
|---|---|---|---|---|
| `spotify_pedido` | `no-reply@spotify.com` | Empieza con «Confirmación de tu pedido» (con o sin «de»; el nombre del plan puede ir entre comillas) | Alta o renovación de plan, con recibo en PDF adjunto. **Variante mensual:** trae «cargo mensual de MXN n». **Variante prepago:** dice «Al completar tu compra, autorizas…», sin monto ni frecuencia | **Extraer** (ver abajo). La variante prepago es el evento `pedido_prepago` y no es una suscripción por sí sola |
| `spotify_pago_fallido` | `no-reply@spotify.com` | «¡Ups! Hubo un problema con el pago», «No podemos procesar el pago», «Recordatorio: actualiza los datos de pago» | Aviso de cobro rechazado o de datos de pago por actualizar. Sin monto | Registrar **evento `fallo`** con fecha |
| `spotify_ciclo_de_vida` | `no-reply@spotify.com` | «Tu plan … expira pronto», «Ya no tienes el plan …», «¿De verdad quieres abandonar Premium?», «Perdiste el acceso a Premium Family», «Pronto perderás el acceso a …» | El plan está por vencer o ya terminó | Registrar **evento `vencimiento_proximo` o `plan_terminado`** con fecha. Afecta el estado (ADR-0016) |
| `spotify_ruido` | `no-reply@spotify.com`, `no-reply@alerts.spotify.com`, `no-reply@legal.spotify.com` | Conciertos, regalos, «Nuevo inicio de sesión», «Tu código de inicio de sesión…», «Recordatorio para miembros de Premium» | Marketing, seguridad o avisos legales | **Descartar**: `marketing`, `codigo_acceso` o `aviso_cuenta` |
| `uber_recibo` | `noreply@uber.com` (nombre visible «Recibos de Uber») | «Tu viaje Uber del …» | Recibo de un viaje | **Extraer** como evento de hábito |
| `uber_promo` | `uber@uber.com` | Promociones | Marketing. Su pie «Cancelar suscripción» es **darse de baja del boletín**, no una suscripción | **Descartar**: `marketing` |
| `epic_aviso` | `help@acct.epicgames.com` | Varios | Avisos de cuenta. Sin revisar si hay recibos de compra | Descartar `aviso_cuenta` por ahora |
| `pearson_unico` | `pearsonvueconfirmation@e.pearson.com` | Confirmaciones | Examen único | Descartar `unico` |
| `google_play` | `googleplay-noreply@google.com` | Varios | **Por revisar** (puede ser suscripción o compra) | Pendiente |
| `nu_aviso` | `nu@nu.com.mx` | Varios | **Por revisar** si traen el estado de cuenta | Pendiente (prueba de 30 min en el plan) |

## Extracción: `spotify_pedido`

| Campo | Fuente | Ejemplo de forma | Notas |
|---|---|---|---|
| `plan` | Línea bajo «Artículos» | «Premium para Estudiantes» | Normalizar a un nombre de plan |
| `fecha` | Línea bajo «Fecha» | «6 de noviembre de 2026» | Convertir a fecha ISO |
| `id_factura` | Línea bajo «ID de la factura» | Identificador tipo UUID | Es evidencia, no se muestra completo |
| `monto` y `moneda` | Frase «cargo mensual de MXN <n>» | `MXN`, número | Moneda del texto, no se asume |
| `frecuencia` | La misma frase | «mensual» | `origen_frecuencia = declarada` (ADR-0006) |
| `adjunto_pdf` | Metadatos del mensaje | Hay un PDF | **No se descarga** en la v1 |

Resultado: una suscripción `mensual`, `declarada`, confianza media, estado `activa` salvo que un `fallo` posterior no tenga confirmación.

## Extracción: `uber_recibo`

| Campo | Fuente | Notas |
|---|---|---|
| `fecha_hora` | Encabezado del recibo | Zona horaria de México |
| `total` y `moneda` | Línea «Total MXN <n>» | Es el monto del evento |
| `tarifa_viaje` | Línea «Tarifa del viaje» | Opcional |
| `contribucion_pct` | «Contribución gubernamental» | Opcional |

No se guardan direcciones de origen ni de destino aunque estén en el cuerpo.

## Reglas de descarte (códigos)

| Código | Cuándo |
|---|---|
| `marketing` | Promociones, recomendaciones, regalos, boletines |
| `codigo_acceso` | Asuntos o cuerpos con códigos de un solo uso |
| `aviso_cuenta` | Seguridad, términos legales, notificaciones de cuenta |
| `unico` | Eventos únicos (exámenes, compras sueltas) |
| `personal` | Correos de personas |
| `no_recurrente` | Cobros que no forman patrón |

## Reglas de decisión del Detective

1. Un cobro **único** nunca es suscripción.
2. Una suscripción puede nacer de **un solo correo** si declara su cadencia (ADR-0006). Se marca confianza media.
3. Un pago fallido **sin** confirmación de pedido posterior deja la suscripción `en_riesgo`.
4. Un «Cancelar suscripción» en un pie de correo **no** es evidencia de suscripción.
5. Un hábito solo se registra con recibos reales, no con promociones (ADR-0015).

## Cosas que no se saben todavía

- Si los 6 correos de Nu traen el estado de cuenta adjunto.
- Si los 2 correos de Google Play son una suscripción o una compra.
- Si Epic Games manda recibos de compra con otro asunto.

## Procedimiento de búsqueda (aprendido en la primera prueba)

- **Paginación.** El servicio puede devolver 50 hilos sin `nextPageToken` aunque el estimado sea mayor (en la prueba, 50 de unos 63; un token inventado devolvió la misma página). Si el estimado supera lo recibido y no hay token, **partir la consulta en ventanas de fechas** (`after:` y `before:`, por trimestre) hasta cubrir todo. No inventar tokens.
- **Fechas.** La vista `THREAD_VIEW_MINIMAL` no trae fecha. Para fechar un mensaje se permite `get_message` con `METADATA_ONLY`, que no trae cuerpo. **«Abrir» significa leer el cuerpo.**
- **Ventana de 13 meses:** `after:` es el día 1 del mes de hace 13 meses.
- **Confianza numérica:** 0.6 para frecuencia `declarada`, 0.9 para `observada`, 0.3 para `desconocida`.
- **Evidencia:** todos los mensajes que respaldan la suscripción (pedidos mensuales y prepago), con solo `id` y `fecha`.

## Hallazgos de la primera prueba del Detective (Spotify, 11 dic 2026)

- Se revisaron 50 de unos 63 hilos. Hubo 4 pedidos (dos con «cargo mensual» y dos prepago), 1 fallo con el asunto del patrón más 3 avisos de pago fuera del patrón, avisos de ciclo de vida del plan (expiración y fin) y mucho ruido.
- El historial **no es un cobro mensual limpio**: mezcla pedidos mensuales y prepago, varios fallos de pago y avisos de que el plan termina. El estado `activa` no puede decidirse sin ordenar esos eventos por fecha (ADR-0016).
- Los asuntos de ciclo de vida y de pago fuera del patrón se contaron como `sin_clasificar`, lo que muestra que la lista de patrones debe ampliarse con cada servicio.
- **Pendiente de confirmar con el usuario:** si hoy el plan está activo y si paga cada mes o por periodos prepagados.

El remitente legal de Spotify también puede enviar un aviso `vencimiento_proximo`; clasifica por el contenido del aviso.
