# ADR-0014: Capa adaptadora para el empaquetado del panel (formato aún desconocido)

- **Estado:** Aceptada (con supuestos marcados)
- **Fecha:** 2026-12-11
- **Origen:** Decisión del usuario («diseño con supuestos marcados y yo pregunto a los organizadores»)

## Contexto

No hay documentación pública de los paneles de comunidad de Deska (se buscó en la web y no apareció). Lo que sí se sabe por la herramienta de Deska:

- La página del panel se arranca en segundo plano, aunque no esté abierta.
- Cada acción se declara como **lectura** o **escritura**, con descripción y esquema de entrada. Las lecturas llevan esquema de salida.
- Una escritura responde `{ ok, revision?, error? }`.
- El contenido de una lectura llega al agente como dato no confiable. Tras una lectura, la tarea queda en modo «pedir aprobación».

No se sabe cómo se declara el manifiesto, cómo se registran las acciones, cómo se instala ni cómo se prueba.

## Decisión

- La lógica de las acciones vive en `lib/actions/*` como funciones puras con esquemas de validación (independientes de Deska).
- Una **capa adaptadora** (`lib/panel-adapter`) traduce esas funciones al formato de Deska. Cuando se conozca el formato real solo se cambia esa capa.
- Todo lo que se asuma del formato queda marcado **[SUPUESTO]** en los documentos.

## Alternativas consideradas

| Alternativa | Motivo de descarte |
|---|---|
| Esperar la especificación antes de empezar | Bloquea 13 horas ya escasas |
| Acoplar las acciones al formato supuesto | Se rehace todo si el supuesto era erróneo |

## Consecuencias

- Las preguntas abiertas están en `docs/preguntas-organizadores.md` y deben resolverse antes del bloque de instalación en Deska.
- Existe el riesgo de que el formato real imponga cambios de almacenamiento. Ver ADR-0009.

## Referencias

DISENO.md §4 y §12.
