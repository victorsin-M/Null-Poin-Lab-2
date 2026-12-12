# Instrucciones de trabajo

Para futuros cambios aplica el [ciclo de trabajo](docs/flujo-de-trabajo.md). La tarea coordinadora usa tareas hijas de Deska. Cada tarea etiquetada `[ciclo-piv fase=... vuelta=...]` ejecuta exclusivamente su fase y no delega ni inicia otro ciclo. Las instrucciones explícitas del usuario prevalecen, incluso cuando limitan el trabajo a una fase.

Respeta las decisiones del proyecto, la privacidad del correo y las reglas de aprobación. El ciclo no requiere git. No alteres trabajo ajeno ni detengas tareas existentes.

El ciclo se usa solo para cambios; las consultas se responden directamente. Planear y verificar usan Claude `claude-opus-5-5`, `xhigh`, modo plan; implementar usa Codex `gpt-6.1-terra`. Solo se implementa con un plan válido. Un veredicto PENDIENTE o incompleto (vacío, ambiguo o APROBADO sin evidencia de todos los criterios) inicia la vuelta siguiente desde planear. Si falla el inicio de cualquier fase, resolver la causa y reintentar la misma fase sin cambiar el modelo; si no tiene solución, informar el bloqueo y terminar. Ante BLOQUEADO o un bloqueo externo real, hacer lo independiente, comunicar lo que falta y por qué, y terminar.
