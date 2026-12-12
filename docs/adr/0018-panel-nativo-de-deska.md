# ADR-0018: panel nativo de Deska

Estado: propuesta implementada; pendiente de verificación y carga manual.

El panel comunitario de Margen se entrega como carpeta autocontenida con manifiesto `schema: 1`, `sdk: 8`, permiso `agent` y cinco acciones. La interfaz controla las aprobaciones; el MCP no puede aprobar. El almacenamiento del panel pertenece a Deska; la web y el adaptador PostgreSQL mantienen su arquitectura separada. Esta decisión sustituye el puente genérico previsto en ADR-0014 para el panel nativo, sin modificar la decisión histórica.

Los esquemas omiten nulos y evidencia, limitan colecciones y no exceden cuatro niveles. Los enlaces de ayuda se muestran como texto. Los datos ficticios no aceptan escrituras de agentes. La cola por página y la relectura de revisión reducen conflictos, pero no constituyen una transacción atómica entre copias: el SDK no expone comparación y escritura atómicas. No debe suponerse que escrituras simultáneas en dos páginas distintas estén serializadas.

Evidencia consultada el 11 de diciembre de 2026: [referencia del manifiesto](https://www.deska.dev/docs/panel-manifest), [MCP para paneles](https://www.deska.dev/docs/panel-mcp) y [tutorial del primer panel](https://www.deska.dev/docs/tutorial-first-panel). La segunda fuente especifica SDK 8 para `summary`, los límites y la exclusión de red; la tercera describe el almacenamiento compartido y la carga del SDK. La aceptación real mediante Load a folder queda por comprobar manualmente en Deska.

## Actualización — 2026-12-12

El panel local [deska/margen](../../deska/margen/LEEME.md) usa SDK 8 y cinco acciones, sin red y con almacenamiento independiente de la web. Deska respondió a `obtener_panorama` con `sin_datos` y revisión 0. Se ensayó en memoria; faltan el recorrido manual completo con un perfil aislado y la grabación manual del vídeo.

La web privada usa PGlite. Supabase es opcional: [scripts/supabase-local.ps1](../../scripts/supabase-local.ps1) sirve solo para un ejemplo sintético; el esquema `margen_ejemplo` fue migrado y probado con TLS ([documentación](../supabase.md)).

## Actualización — Gestor real (2026-12-12)

El Gestor deja de ser simulado con datos reales: es un agente de Deska que recibe la instrucción «Gestiona mis aprobaciones» y llama a `reportar_resultado`. Con `listo_para_confirmar` el panel toma la guía del directorio según el servicio objetivo; si se omite el enlace lo completa, un enlace distinto devuelve `invalid` y un servicio sin guía devuelve `not_found`, sin cambiar el estado. El registro del gestor ya no lleva «[simulado]». `ejecutarGestor` devuelve `conflict` fuera del ejemplo y conserva «[simulado]» dentro de él. La lógica vive en `deska/margen/gestor.js`, porque `nucleo.js` debe seguir siendo copia literal de `web-demo/src/vendor/nucleo.js`.

Permisos: `["agent","clipboard-write"]`. El SDK 8 no inicia tareas; `deska.agent.offer({text})` (permiso `agent`, hasta 8000 caracteres) solo propone el texto y la persona pulsa *Send to task*. `navigator.clipboard` no funciona en el sandbox, por lo que la copia usa `deska.clipboard.write`; si falla, el texto queda seleccionado para Ctrl+C. Fuentes: [panel-mcp](https://deska.dev/docs/panel-mcp), [panel-sdk](https://deska.dev/docs/panel-sdk) y [panel-sandbox](https://deska.dev/docs/panel-sandbox).

Límites: la oferta y la copia solo se probaron en el host simulado; Deska puede pedir recargar o volver a aprobar el panel por el permiso nuevo; las acciones sin guía quedan `aprobada`; los enlaces siguen mostrándose como texto y el MCP nunca aprueba (ADR-0003).
