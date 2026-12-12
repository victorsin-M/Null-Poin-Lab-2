# Plan de 13 horas con criterios de «hecho»

Es el plan de `DISENO.md` §10 convertido en una lista de verificación. Cada bloque tiene una **definición de hecho**. Si un bloque no cumple, no se pasa al siguiente sin decidir qué recortar (ADR-0012).

## Antes de la hora 0

- [ ] Enviar `docs/preguntas-organizadores.md` (P0 primero).
- [ ] Crear el proyecto de Supabase y guardar las claves en variables de entorno.
- [ ] Confirmar con el usuario el estado actual de Spotify (¿el pago fallido de agosto ya se resolvió?).

## Hora 0 a 1: proyecto y esquema

- [ ] Proyecto Next.js creado y corriendo.
- [ ] Tablas del esquema (`DISENO.md` §5) creadas en Supabase.
- [ ] Capa de almacenamiento aislada (`lib/store`) con lectura y escritura probadas.
- **Hecho cuando:** se inserta y se lee una suscripción de prueba desde una ruta de la aplicación.

## Hora 1 a 3: acciones y cálculos

- [ ] Las 5 acciones como funciones puras con validación estricta (`lib/actions/*`).
- [ ] Cálculos: costo anual, normalización de periodo, comprometido y disponible.
- [ ] Pruebas unitarias de los cálculos y de las validaciones.
- [ ] Capa adaptadora de panel (`lib/panel-adapter`) con el formato **supuesto** (ADR-0014).
- **Hecho cuando:** las pruebas pasan y `obtener_panorama` devuelve una estructura completa con datos de prueba.

## Hora 3 a 5: Detective sobre Gmail real

- [ ] Instrucción del Detective lista (`docs/prompts-agentes.md`), incluido el paso de `ToolSearch`.
- [ ] Extracción de `spotify_pedido`, `spotify_pago_fallido` y `uber_recibo`.
- [ ] Descartes con código y conteo.
- [ ] `registrar_hallazgos` guardando datos reales.
- **Hecho cuando:** una tarea de Claude Code llena el panorama con datos reales **sin guardar asuntos ni cuerpos** (se verifica revisando las filas).

## Hora 5 a 7: interfaz del panel

- [ ] Registro de acciones de los agentes.
- [ ] Tarjeta de presupuesto con total, comprometido y disponible.
- [ ] Botones Aprobar, Rechazar y Deshacer con **token de sesión de UI** (ADR-0003).
- [ ] Etiqueta visible «datos de ejemplo» cuando aplique.
- **Hecho cuando:** se puede aprobar y deshacer una acción desde la interfaz y un agente **no** puede hacerlo.

## Hora 7 a 8: Estratega

- [ ] Reglas de `DISENO.md` §8 implementadas y probadas.
- [ ] `mantener`, `revisar_pago` y «no es hábito» producen entradas con motivo.
- **Hecho cuando:** con los datos reales aparece al menos una decisión razonada en el registro.

## Hora 8 a 10: estado de cuenta de Nu (recortable)

- [ ] **Prueba de 30 minutos:** ¿los correos de Nu traen el estado de cuenta adjunto?
- [ ] Si sí: ingestión y confirmación de la frecuencia (`declarada` pasa a `observada`).
- [ ] Si no, o si pasan 30 minutos: **cortar** y avanzar.
- **Hecho cuando:** hay una frecuencia confirmada o un corte documentado en el registro de decisiones.

## Hora 10 a 11: Gestor

- [ ] Directorio JSON de 5 a 6 servicios (enlace, pasos, fecha de «verificado»).
- [ ] `reportar_resultado` solo acepta acciones aprobadas.
- [ ] *(Extra)* Navegación hasta el último paso con `listo_para_confirmar`.
- **Hecho cuando:** una acción aprobada termina con una guía visible en la interfaz.

## Hora 11 a 12: instalar en Deska y modo ejemplo

- [ ] Instalar como panel en Deska según el formato real.
- [ ] Otro agente de Deska llama `obtener_panorama` con éxito.
- [ ] Botón «Cargar ejemplo» con la etiqueta visible.
- **Hecho cuando:** el flujo completo corre dentro de Deska de punta a punta.

## Hora 12 a 13: ensayo y entrega

- [ ] Ensayo del guion de 3 minutos (`DISENO.md` §11), dos veces.
- [ ] Video de respaldo grabado y **con datos personales difuminados**.
- [ ] Una diapositiva de limitaciones honestas (`docs/producto.md`).
- **Hecho cuando:** hay una demo ensayada y un video de respaldo.

## Si vamos tarde (orden de recorte)

1. Navegador del Gestor.
2. Estado de cuenta de Nu.
3. Próximos cobros.
4. Modo ejemplo se reduce a un video.

**No se recorta:** las acciones, el Detective sobre Gmail real y la aprobación en la interfaz.

## Riesgos que se vigilan cada hora

- El formato real del panel (bloques de 3 y de 11 a 12).
- Que el agente no cargue las herramientas diferidas de Gmail (ADR-0005).
- Que un correo inesperado contenga instrucciones: se ignoran y se reportan.

La coordinación de cambios sigue el [flujo de trabajo](flujo-de-trabajo.md); el tiempo por sí solo no detiene el ciclo.
