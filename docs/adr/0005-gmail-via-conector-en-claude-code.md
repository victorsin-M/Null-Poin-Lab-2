# ADR-0005: Gmail mediante el conector de Claude Code; el Detective corre sobre Claude Code

- **Estado:** Aceptada (verificada con pruebas)
- **Fecha:** 2026-12-11
- **Origen:** Decisión derivada de una verificación

## Contexto

Había que saber si los agentes de Deska pueden leer Gmail sin construir un OAuth propio. Un OAuth propio exigiría modo *Testing* (hasta 100 usuarios, tokens de 7 días) y no cabe en 13 horas.

Se hicieron cuatro pruebas de solo lectura con tareas hijas:

| Prueba | Agente | Resultado |
|---|---|---|
| Primera | Claude Code | «No tengo Gmail». No cargó las herramientas diferidas |
| Primera | Codex | «No tengo Gmail» |
| Reintento con `ToolSearch` | Claude Code | **Funcionó.** Una búsqueda de solo lectura devolvió un conteo correcto |
| Reintento | Codex | Plugin de Gmail **habilitado pero no instalado**, sin herramientas ejecutables |

## Decisión

- El **Detective corre sobre Claude Code** usando el conector `claude.ai Gmail`.
- La instrucción del Detective **debe empezar cargando las herramientas diferidas** con `ToolSearch` (por ejemplo `select:mcp__claude_ai_Gmail__search_threads`) antes de concluir que no tiene Gmail.
- Codex queda fuera del flujo de lectura de correo mientras no tenga su plugin de Gmail instalado. Sus herramientas tienen otros nombres, así que la instrucción dice «usa la herramienta de búsqueda de correo que tengas».
- El Detective corre con **aprobación requerida para cualquier herramienta de Gmail que no sea de lectura**. El conector expone enviar, responder, reenviar, borrar, etiquetar y crear borradores.

## Alternativas consideradas

| Alternativa | Motivo de descarte |
|---|---|
| OAuth propio en la aplicación | Verificación de Google, tokens de 7 días y trabajo que no cabe en 13 horas |
| Subir correos a mano | No cumple «el agente hace el trabajo» |

## Consecuencias

- Si la instrucción olvida cargar las herramientas diferidas, el agente concluirá erróneamente que no tiene Gmail. **Fue exactamente lo que pasó en la primera prueba.**
- Falta confirmar si Deska permite limitar herramientas por tarea. Si no, la aprobación manual y la instrucción son la única barrera contra el uso de herramientas de escritura.

## Referencias

DISENO.md §4, §9 y §12. `docs/seguridad.md`.
