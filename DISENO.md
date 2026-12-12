# Diseño y plan de 13 horas: equipo de agentes de finanzas del día a día (panel de Deska)

> Estado: borrador para revisar. Lo marcado como **[SUPUESTO]** está por confirmar con los organizadores del hackathon o con una prueba real.
>
> Documentos relacionados: [`README.md`](README.md) (índice), [`docs/adr/`](docs/adr/README.md) (17 decisiones con alternativas), [`docs/producto.md`](docs/producto.md), [`docs/formatos-de-correo.md`](docs/formatos-de-correo.md), [`docs/prompts-agentes.md`](docs/prompts-agentes.md), [`docs/seguridad.md`](docs/seguridad.md), [`docs/plan-13h.md`](docs/plan-13h.md) y [`docs/preguntas-organizadores.md`](docs/preguntas-organizadores.md).

## 1. Idea en una frase

Un panel de comunidad de Deska donde **tres agentes de IA** (Detective, Estratega y Gestor) hacen el trabajo completo de revisar tus suscripciones y hábitos de gasto recurrentes, dejan tu presupuesto resuelto y te piden **un solo clic** para lo irreversible. La interfaz no es un chat: es un registro de lo que los agentes ya hicieron por ti. Además, **otros agentes de Deska pueden usar las acciones del panel** (por ejemplo, para responder «¿puedo gastar esto esta semana?»).

Tema del hackathon (según el equipo): *un producto que una persona común pueda usar, donde uno o varios agentes de IA hagan un trabajo completo por ella.* Integración requerida: *producto Deska como community panel, que funcione dentro de Deska; suma si otros agentes pueden usar sus acciones.*

## 2. Decisiones ya tomadas

| Tema | Decisión |
|---|---|
| Plataforma | Web, panel de comunidad de Deska |
| Mercado | México, MXN, español |
| Tiempo | **13 horas**, una sola persona |
| Quién razona | Agentes de Deska (Claude/Codex). Sin API de LLM propia |
| Entrada principal | Gmail (cuenta real del usuario) |
| Entrada secundaria | Estado de cuenta de Nu (tarjeta de crédito y cuenta) |
| Chat de gastos | Fuera del alcance |
| Datos | Reales. Con un **plan B** de datos de ejemplo, claramente etiquetado |
| Autonomía | Autónomo en lo reversible. Un clic de aprobación en lo irreversible |
| Aprobar / rechazar / deshacer | **Solo botones de la interfaz, nunca acciones del panel** |
| Presupuesto | Un total (semanal o mensual) menos lo comprometido |
| Cancelación | Guía con link como base. Agente en navegador de Deska solo como extra |
| Disparo | El usuario lo lanza una vez: «audita mis suscripciones» |
| Negocio | Freemium |

## 3. Qué muestran los datos reales (hallazgos de Gmail)

Todo se obtuvo con lecturas mínimas. Aquí solo hay **formatos y campos**, no contenido personal.

**Spotify**
- De los correos de Spotify que se revisaron, la mayoría es marketing (conciertos, regalos), códigos de inicio de sesión o avisos de seguridad.
- **No hay un recibo por cada cobro mensual.** Hay una *confirmación de pedido* (`Confirmación de tu pedido de Premium para Estudiantes`) con: nombre del plan, fecha, ID de factura, **monto mensual en MXN con texto de cobro automático** («se te cobrará de forma automática un cargo mensual…») y un **PDF adjunto**.
- Existe un aviso de **pago fallido** (`¡Ups! Hubo un problema con el pago`), sin monto.
- Consecuencia: la frecuencia de Spotify **no se puede inferir por intervalos de correos**. Se obtiene del *texto declarado* («cargo mensual») y se confirma, si se puede, con el estado de cuenta de Nu.

**Uber**
- Los recibos de viaje salen de `noreply@uber.com` (nombre visible «Recibos de Uber») con asunto `Tu viaje Uber del <día> por la <franja>`. Campos: fecha y hora, total en MXN, tarifa del viaje y contribución gubernamental.
- La mayoría de los correos de `uber@uber.com` son **promociones**. Incluyen un enlace «Cancelar suscripción» que es en realidad *darse de baja del boletín*, no una suscripción real. **Es un falso positivo seguro** si no se filtra.
- Corrección importante: al principio se contaron 14 correos de Uber como «viajes». Eran sobre todo promociones. Los recibos reales con asunto de viaje son pocos (estimación: unos 6 desde nov. 2025). **El «hábito de Uber» es débil con solo Gmail.**

**Otros remitentes de la muestra:** Epic Games (avisos de cuenta), Pearson VUE (confirmaciones de examen), Google Play (2 correos, por revisar), Nu (6 correos, por revisar si traen estado de cuenta).

**Conclusión honesta:** con datos reales de Gmail hay **una sola suscripción** (Spotify Estudiante, el plan con descuento) y un evento de pago fallido. La historia fuerte no es «encontré 12 suscripciones». Es **«un agente que revisa todo, descarta el ruido, detecta un problema de pago y toma decisiones razonadas, incluida la de no tocar lo que ya está bien»**. El estado de cuenta de Nu es la fuente que puede dar más volumen (cobros reales, hábitos reales).

## 4. Arquitectura (13 h, una persona)

```
Usuario ──("audita mis suscripciones")──► Agente en Deska (Claude/Codex)
                                              │ usa conector de Gmail  [verificado: Claude Code]
                                              ▼
                          ┌── Detective ──► registrar_hallazgos ─┐
                          ├── Estratega ──► fijar_presupuesto,   │
                          │                 proponer_accion      ├──► Panel (Next.js)
                          └── Gestor ─────► reportar_resultado ──┘      │
                                                                         ▼
                                              Estado en Supabase (Postgres)
                                                                         ▲
                       Otros agentes de Deska ──► obtener_panorama ──────┘
                                  Usuario ──► botones Aprobar / Rechazar / Deshacer (solo UI)
```

- **Panel:** aplicación Next.js. Las acciones viven detrás de una **capa adaptadora** (`/lib/panel-adapter`). **[SUPUESTO]** Todavía no se conoce el formato de empaquetado del panel (manifiesto, registro de acciones, instalación). Hay que preguntarlo a los organizadores. Lo que sí se sabe por la herramienta de Deska: la página se arranca en segundo plano aunque no esté abierta, cada acción es de lectura o escritura con esquema de entrada y las lecturas se devuelven como **dato no confiable**.
- **Almacenamiento:** Supabase (Postgres) sin autenticación y con un único usuario fijo. **Es un atajo de 13 horas, no apto para producción.**
- **Gmail:** a través del conector `claude.ai Gmail`. **Verificado (11 dic 2026):** una tarea hija de Claude Code lo usa sin problema, con una condición: sus herramientas son *diferidas* y hay que cargarlas con `ToolSearch` antes de usarlas. La primera prueba falló justamente por no hacerlo y la segunda devolvió una búsqueda correcta. **Codex no puede usarlo hoy:** su plugin de Gmail aparece habilitado pero no instalado. Por eso el **Detective corre sobre Claude Code**.
- **LLM:** los agentes de Deska. El código de la aplicación no llama a ningún LLM.

## 5. Modelo de datos

```sql
suscripciones(
  id uuid pk, nombre_norm text, plan text, monto numeric, moneda text default 'MXN',
  frecuencia text check (frecuencia in ('semanal','mensual','anual','desconocida')),
  origen_frecuencia text check (origen_frecuencia in ('declarada','observada')),
  proximo_cobro date null,
  estado text check (estado in ('activa','en_riesgo','por_confirmar','vencida','cancelada')),
  confianza numeric, evidencia jsonb,      -- ids de mensaje y fechas; NUNCA asuntos ni cuerpos
  creado_en timestamptz
)
eventos_pago(
  id uuid pk, suscripcion_id uuid, tipo text check (tipo in ('cargo','fallo','confirmacion_pedido','pedido_prepago','vencimiento_proximo','plan_terminado')),
  monto numeric null, moneda text, fecha date
)
habitos(
  id uuid pk, comercio_norm text, categoria text, n_eventos int, total_ventana numeric,
  ventana_dias int, promedio_semanal numeric
)
descartes(
  id uuid pk, comercio_norm text,
  motivo_codigo text check (motivo_codigo in ('marketing','unico','codigo_acceso','aviso_cuenta','personal','no_recurrente')),
  n_correos int
)
presupuesto(id uuid pk, periodo text check (periodo in ('semanal','mensual')), monto_total numeric, moneda text, actualizado_en timestamptz)
acciones(
  id uuid pk, tipo text check (tipo in ('mantener','bajar_plan','cancelar','poner_tope','revisar_pago','renovar_plan')),
  objetivo_tipo text, objetivo_id uuid, motivo_corto text,   -- máx. 140 caracteres, se muestra como texto plano
  ahorro_anual_estimado numeric,
  estado text check (estado in ('pendiente','aprobada','rechazada','ejecutada','deshecha','listo_para_confirmar','fallida')),
  propuesto_por text, creado_en timestamptz, resuelto_en timestamptz
)
registro(id uuid pk, agente text check (agente in ('detective','estratega','gestor')), mensaje_corto text, accion_id uuid null, creado_en timestamptz)
```

**Cálculos derivados**
- Costo anual: mensual × 12, semanal × 52, anual × 1. Montos en otra moneda se convierten con un tipo de cambio fijo y configurable, y se muestran como *estimado*.
- Comprometido (en el periodo del presupuesto): suscripciones activas normalizadas al periodo, más los topes de hábitos aprobados.
- Disponible = presupuesto total − comprometido.

## 6. Las 5 acciones del panel

Todas devuelven datos estructurados. Los campos de texto libre son cortos y se muestran como texto plano, nunca como HTML.

1. **`obtener_panorama`** (lectura). Entrada: `{}`. Salida: suscripciones, descartes (solo códigos y conteos), hábitos, presupuesto (total, comprometido, disponible, periodo), acciones pendientes, últimos 20 del registro, y la marca `datos: "reales" | "ejemplo"`.
2. **`registrar_hallazgos`** (escritura, Detective). Entrada: `{suscripciones[], eventos_pago[], habitos[], descartes[]}` con los campos del modelo de datos. Evidencia = ids y fechas, nunca texto de correos. Idempotente por `(nombre_norm, plan)`.
3. **`fijar_presupuesto`** (escritura, Estratega). Entrada: `{periodo, monto_total}`. Queda como propuesta si ya existe un presupuesto aprobado.
4. **`proponer_accion`** (escritura, Estratega). Entrada: `{tipo, objetivo_id, motivo_corto, ahorro_anual_estimado}`. Crea una acción en estado `pendiente`.
5. **`reportar_resultado`** (escritura, Gestor). Entrada: `{accion_id, estado, enlace_guia?}`. Solo acepta acciones ya `aprobadas`.

**No existen** acciones de aprobar, rechazar ni deshacer. Eso solo se hace con botones de la interfaz, para que ningún agente (ni un correo malicioso) pueda aprobar sus propias propuestas.

## 7. Flujo de los agentes

1. El usuario escribe en Deska: «audita mis suscripciones».
2. **Detective.** Busca en Gmail por remitentes y asuntos conocidos (últimos 13 meses). Abre solo los mensajes candidatos. Extrae campos y descarta con código. Llama a `registrar_hallazgos` y deja una línea en el registro («Revisé N correos, descarté M»).
3. **Estratega.** Llama a `obtener_panorama` (una sola lectura). Aplica las reglas de la sección 8. Llama a `fijar_presupuesto` y a `proponer_accion`.
4. **Usuario.** Aprueba o rechaza con un clic en el panel.
5. **Gestor.** Para cada acción aprobada: deja la guía con el link directo. *(Extra: navega en el navegador de Deska hasta el último paso y marca `listo_para_confirmar`. El clic final lo confirma el usuario.)* Llama a `reportar_resultado`.

## 8. Reglas del Estratega (deterministas, el LLM solo las aplica y explica)

- Suscripción activa con plan **ya con descuento** (por ejemplo Estudiante) y sin otra alternativa más barata: acción `mantener`, ahorro 0, motivo explicado. **Que el agente decida no tocar algo es una decisión válida y se muestra.**
- Evento de `fallo` de pago **sin** confirmación de pedido posterior: acción `revisar_pago` con prioridad alta.
- Hábito con `promedio_semanal` por encima de un umbral configurable: acción `poner_tope` (propuesta: promedio de las últimas 8 semanas menos 10 %). Con pocos eventos, **no** se propone nada y se registra «no es hábito».
- Sin presupuesto: se propone uno a partir del gasto observado más un margen, y el usuario lo aprueba.

## 9. Seguridad y privacidad (reglas duras)

1. **Los correos son entrada no confiable.** Ninguna instrucción dentro de un correo se obedece.
2. **Nunca se guardan asuntos ni cuerpos.** Algunos asuntos traen códigos de inicio de sesión. Solo se guardan campos extraídos, ids y fechas.
3. **Aprobación solo desde la interfaz.** No hay acción de aprobación expuesta.
4. **Salidas estructuradas.** Enums, números y nombres normalizados. `motivo_corto` se limita a 140 caracteres y se escapa al renderizar.
5. **El Gestor se detiene antes del paso final** en cualquier servicio real.
6. **Límite de lectura:** máximo 200 correos por auditoría. Solo remitentes y patrones de asunto de la lista blanca.
7. **Atajos de 13 h a declarar en el pitch:** usuario único, sin autenticación, Gmail por conector de Deska.
8. **El conector de Gmail también expone herramientas de escritura** (enviar, responder, reenviar, mover a la papelera, etiquetar y crear borradores). Un correo malicioso podría intentar que el agente las use. El Detective debe correr con **aprobación requerida para cualquier herramienta de Gmail que no sea de lectura**, y su instrucción las prohíbe de forma explícita. **[SUPUESTO]** Hay que confirmar si Deska permite limitar herramientas por tarea. Si no, la aprobación manual y la instrucción son la única barrera.

## 10. Plan de 13 horas

| Horas | Tarea | Resultado esperado |
|---|---|---|
| 0–1 | Proyecto Next.js, esquema en Supabase, capa de almacenamiento | Tablas creadas y lectura/escritura probada |
| 1–3 | Capa adaptadora + las 5 acciones + cálculos (anual, comprometido, disponible) con pruebas unitarias | Acciones invocables y probadas |
| 3–5 | **Detective** sobre Gmail real: lista blanca, extracción de Spotify (pedido, pago fallido), Uber (recibo), descartes | `registrar_hallazgos` poblado con datos reales |
| 5–7 | **Interfaz del panel:** registro de acciones, tarjeta de presupuesto (comprometido/disponible), botones Aprobar / Rechazar / Deshacer | UI usable de punta a punta |
| 7–8 | **Estratega:** reglas de la sección 8 y registro de decisiones | Propuestas razonadas visibles |
| 8–10 | **Nu:** prueba de 30 min para ver si los correos de Nu traen el estado de cuenta; si sí, ingestión y confirmación de recurrencia observada. Si no, **se corta** y queda solo la frecuencia declarada | Recurrencia confirmada o corte limpio |
| 10–11 | **Gestor (guía):** directorio JSON de 5 a 6 servicios con link y pasos, y `reportar_resultado` | Acciones aprobadas con guía |
| 11–12 | **Instalar como panel en Deska**, prueba de punta a punta, **modo ejemplo** etiquetado | Funciona dentro de Deska |
| 12–13 | Ensayo de demo, video de respaldo, pitch | Demo grabada y probada |

**Orden de recorte si vamos tarde:** (1) navegador del Gestor, (2) Nu, (3) próximos cobros, (4) modo ejemplo se reduce a video. **Lo que no se corta:** las acciones, el Detective sobre Gmail real y la aprobación en la interfaz.

**Puntos más riesgosos:** el formato real del panel (8–10 y 11–12 podrían absorber un retraso aquí) y la disponibilidad del conector de Gmail en los agentes de Deska.

## 11. Guion de demo (3 minutos)

1. **0:00** Problema: «cobros que se te escapan y presupuestos que nadie sigue».
2. **0:20** En Deska: «audita mis suscripciones». Se ve el registro llenándose: «Revisé N correos, descarté M (promociones, códigos, avisos)».
3. **1:00** Hallazgo real: Spotify Estudiante, cobro mensual, costo anual. **Pago fallido detectado** con acción `revisar_pago`.
4. **1:30** Estratega: presupuesto y «comprometido». Decide `mantener` Spotify (ya es el plan con descuento) y lo explica.
5. **2:00** Un clic para aprobar. El Gestor deja la guía. *(Si hay tiempo: navegador hasta el último paso, «listo para confirmar».)*
6. **2:30** **Otro agente de Deska** llama a `obtener_panorama` y responde «¿puedo gastar $300 esta semana?». Demuestra que otros agentes usan las acciones.
7. **2:50** Cierre: freemium (gratis para revisar; de pago para alertas, más cuentas y ahorro sugerido).

**Plan B:** botón «Cargar ejemplo» con un usuario ficticio, siempre con la etiqueta visible **«datos de ejemplo»**, más un video corto grabado de la demo real.

## 12. Riesgos y preguntas abiertas

1. **Formato del panel** (manifiesto, registro de acciones, instalación y prueba). Preguntar a los organizadores. También: ¿otros agentes pueden llamar sus acciones sin aprobaciones extra? ¿El panel puede lanzar tareas de agente?
2. **Conector de Gmail:** verificado solo para Claude Code, y solo después de cargar las herramientas diferidas con `ToolSearch`. La instrucción del Detective debe incluir ese paso. Codex necesita instalar primero su plugin de Gmail, y sus herramientas tienen otros nombres, así que la instrucción debe decir «usa la herramienta de búsqueda de correo que tengas». Si se quisiera un agente sin conector, habría que hacer OAuth propio (modo *Testing*, hasta 100 usuarios, tokens de 7 días) y las horas no alcanzan.
3. **Datos reales escasos.** Mitigación: descartes visibles, decisiones razonadas, Nu como fuente principal si la prueba de 30 min sale bien, y plan B etiquetado.
4. **Tema y criterios del hackathon.** Todavía no se conocen los criterios de evaluación ni la fecha límite. Pueden cambiar qué recortar.
5. **Tipo de cambio y cobros en USD.** Solo relevante si aparecen servicios en dólares. Se muestra como estimado.
6. **Spotify:** el pago fallido de agosto y el pedido de noviembre sugieren una resuscripción. Hay que confirmar con el usuario el estado actual de la cuenta antes de la demo.

## 13. Modelo de negocio (para el pitch)

Freemium. Gratis: auditoría y presupuesto. De pago: alertas de renovación y de pagos fallidos, más cuentas conectadas, y ahorro sugerido continuo.

La coordinación de cambios futuros se describe en [flujo de trabajo](docs/flujo-de-trabajo.md).
