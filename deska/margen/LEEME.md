# Margen para Deska

Paquete local de panel comunitario. En Deska 2.9.0 o posterior, abre **Build a panel → Load a folder** y selecciona la carpeta `deska/margen` completa. Habilita el permiso para que los agentes usen su MCP y prueba `obtener_panorama` con `{}` en **Try an action**. El almacenamiento pertenece al panel en este equipo. Las aprobaciones son exclusivamente manuales en la interfaz. El ejemplo es ficticio y sus datos están protegidos frente a escrituras de agentes.

## Flujo real

1. **Detective (agente de Deska):** copia u ofrece la instrucción «Audita mis suscripciones» a una tarea con Gmail autorizado; registra hallazgos con `registrar_hallazgos`.
2. **Estratega (reglas del panel):** con datos reales, el panel crea propuestas automáticas por reglas; un agente también puede usar `proponer_accion`.
3. **Aprobación manual:** solo la persona aprueba, rechaza o deshace en esta interfaz (ADR-0003); ninguna acción MCP aprueba.
4. **Gestor (agente de Deska):** copia u ofrece «Gestiona mis aprobaciones». Por cada acción `aprobada` llama a `reportar_resultado` con `listo_para_confirmar` sin enlace; el panel añade la guía de su directorio. Un enlace distinto devuelve `invalid`; un servicio sin guía devuelve `not_found` y la acción sigue `aprobada`. La persona confirma en el sitio del servicio.

El SDK 8 no inicia tareas. **Ofrecer a una tarea** usa `deska.agent.offer` (permiso `agent`, hasta 8000 caracteres) y solo propone el texto: la persona pulsa *Send to task*. **Copiar** usa `deska.clipboard.write` (permiso `clipboard-write`, compatible con `agent`); si falla, el texto queda seleccionado para Ctrl+C. Fuentes: [panel-mcp](https://deska.dev/docs/panel-mcp), [panel-sdk](https://deska.dev/docs/panel-sdk) y [panel-sandbox](https://deska.dev/docs/panel-sandbox). Al cambiar los permisos, Deska puede pedir recargar o volver a aprobar el panel. El **Gestor simulado** solo existe con datos de ejemplo.

El panel no requiere cuentas ni acceso a red y no instala ni publica nada. Los enlaces de ayuda se muestran como texto seleccionable. La web del proyecto es independiente.
