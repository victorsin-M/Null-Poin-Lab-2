# Equipo de agentes de finanzas del día a día (panel de Deska)

Un panel de comunidad de Deska donde tres agentes de IA (**Detective**, **Estratega** y **Gestor**) revisan tus suscripciones y hábitos de gasto recurrentes, dejan tu presupuesto resuelto y te piden **un solo clic** para lo irreversible. No es un chat: la interfaz es un registro de lo que los agentes ya hicieron. Otros agentes de Deska pueden usar sus acciones.

**Estado:** demo local con agentes simulados y controles de aprobación; la web privada usa PGlite. El panel local [deska/margen](deska/margen/LEEME.md) usa SDK 8 y cinco acciones, sin red y con almacenamiento independiente. Deska respondió a `obtener_panorama` con `sin_datos` y revisión 0. Se ensayó en memoria; faltan el recorrido manual completo con perfil aislado y grabar el vídeo manualmente. Flujo real del panel nativo: Detective (agente de Deska) → Estratega por reglas con propuestas automáticas → aprobación manual en la interfaz → Gestor (agente de Deska) que marca `listo_para_confirmar` con la guía del directorio. Las instrucciones se copian (`clipboard-write`) u ofrecen (`deska.agent.offer`) a una tarea; el panel no inicia agentes y el Gestor simulado queda solo para el ejemplo.
**Tiempo disponible:** 13 horas, una persona.
**Mercado:** México (MXN, español).

## Mapa de documentos

| Documento | Para qué sirve |
|---|---|
| [`DISENO.md`](DISENO.md) | Diseño maestro: arquitectura, modelo de datos, las 5 acciones, flujo, reglas y guion de demo |
| [`docs/producto.md`](docs/producto.md) | Problema, usuario, historias, alcance y límites honestos |
| [`docs/adr/`](docs/adr/README.md) | Registros de decisiones, con alternativas descartadas |
| [Demo interactiva](demo/index.html) | Ensayo con datos de ejemplo |
| [Guía de la demo](docs/demo-panel-nativo.md) | Recorrido del panel nativo |
| [ADR 0018](docs/adr/0018-panel-nativo-de-deska.md) | Decisión del panel nativo |
| [`docs/formatos-de-correo.md`](docs/formatos-de-correo.md) | Formatos de correo observados y reglas de extracción |
| [`docs/prompts-agentes.md`](docs/prompts-agentes.md) | Instrucciones de Detective, Estratega y Gestor |
| [`docs/seguridad.md`](docs/seguridad.md) | Amenazas, mitigaciones y riesgos residuales |
| [`docs/flujo-de-trabajo.md`](docs/flujo-de-trabajo.md) | Ciclo de planear, implementar y verificar cambios |
| [`docs/plan-13h.md`](docs/plan-13h.md) | Lista de verificación hora por hora con criterios de «hecho» |
| [`docs/preguntas-organizadores.md`](docs/preguntas-organizadores.md) | Preguntas listas para enviar a los organizadores |

## Orden sugerido de lectura

1. `docs/producto.md` para entender qué se construye.
2. `DISENO.md` para ver cómo.
3. `docs/adr/` para saber **por qué** se decidió cada cosa.
4. `docs/plan-13h.md` para empezar.

## Lo más importante que hay que saber

- **Gmail funciona con agentes de Claude Code**, y solo si cargan sus herramientas diferidas con `ToolSearch`. Codex no lo tiene instalado hoy (ADR-0005).
- **Aprobar solo existe en la interfaz.** Ninguna acción del panel puede aprobar (ADR-0003).
- **Nunca se guardan asuntos ni cuerpos de correos.** Algunos asuntos traen códigos de inicio de sesión (ADR-0008).
- **El panel nativo tiene formato conocido:** carpeta local con SDK 8 y cinco acciones; su almacenamiento es independiente de la web (ADR-0018).

## Supuestos y preguntas abiertas

Se resumen en `DISENO.md` §12 y en `docs/preguntas-organizadores.md`. Siguen abiertas la fecha límite y los criterios del hackathon.

## Desarrollo local

Instala con `npm install`, ejecuta `npm run dev` y abre la aplicación local. Para pruebas: `npm test`, `npm run typecheck` y `npm run build`. La ruta de prueba está desactivada por defecto; habilítala solo localmente con `HABILITAR_RUTA_PRUEBA=1`. PGlite guarda datos locales en `.data/demo`, configurable con `PGLITE_DIR`. Supabase es opcional: [scripts/supabase-local.ps1](scripts/supabase-local.ps1) usa solo un ejemplo sintético; el esquema `margen_ejemplo` fue migrado y probado con TLS ([docs/supabase.md](docs/supabase.md)).

La primera prueba HTTP usó `.data/pglite`. Para probar en aislado, ejecuta `npm run build` y después `node scripts/verificar-http.mjs`: el script crea un directorio propio bajo `.data` y lo elimina al terminar, sin usar la base existente. Puedes indicar otro puerto con `PORT`. Ejecuta también `node scripts/verificar-demo.mjs` para comprobar el flujo completo en otra base aislada. Para otros despliegues de producción configura `PANEL_UI_SECRET` con al menos 32 bytes aleatorios y comparte el mismo valor entre los procesos Next; `npm run real` lo genera automáticamente.

La coordinación ejecuta el importador con `node scripts/importar-privado.ts`, suministrando por stdin JSON validado de `registrar_hallazgos`. El destino es `.data/privado`; para pruebas aisladas se admite `--destino .data/verificacion-NOMBRE`. El importador rechaza bases con datos de ejemplo y muestra conteos, estados, cobertura y propuestas sin identificadores, montos ni motivos. Para abrir el destino privado desde el panel se requiere `PANEL_DATOS_REALES=1`. Configure `TIPO_CAMBIO_USD` para incluir importes en USD; sin ella se excluyen y se cuentan.

La integración disponible es `invocar(nombre, entrada, db?)` y `manifiesto` en `lib/panel-adapter/index.ts`; el tercer argumento permite usar una base aislada. `GET /api/panel` devuelve el manifiesto y `POST /api/panel/{accion}` invoca una acción. El panorama incluye `datos`, `cobertura`, `revision`, eventos, hábitos, presupuesto calculado, acciones y registro, sin evidencia. Los esquemas están en `lib/actions/contrato.ts`; las funciones y `agregarRegistro` e `incrementarRevision` se exportan desde `lib/actions/index.ts`.


El modo privado se inicia con `npm run build` y `npm run real`: activa `PANEL_DATOS_REALES=1`, escucha solo en 127.0.0.1 y genera un secreto aleatorio temporal. Por defecto usa `.data/privado`; la demo sigue usando `.data/demo`. No carga ni reinicia el ejemplo. El importador conserva stdin y genera propuestas pendientes sin duplicarlas; no fija presupuesto ni ejecuta el Gestor. Sin presupuesto el panel lo indica.

`PGLITE_DIR` solo aplica a la demo y nunca puede apuntar a `.data/privado`.
`npm run real` usa siempre `.data/privado`. Detén el panel antes de importar; de otro modo el importador responde `en_uso`.
