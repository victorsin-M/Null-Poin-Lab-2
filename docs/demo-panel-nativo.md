# Guion de demo del panel nativo (3 minutos)

Preparación: usa una instalación o perfil de Deska dedicado a la demo, sin datos personales y con almacenamiento del panel vacío. Todos los datos, importes y agentes del ensayo son ficticios. Si el panel muestra datos de usuario, detén la demostración y utiliza el respaldo local; no los borres ni los muestres.

| Tiempo | Pasos y narración |
|---|---|
| 0:00–0:30 | Presenta Margen: organiza servicios y propuestas para una revisión personal. En Deska 2.9.0 o posterior, abre **Build a panel → Load a folder** y selecciona la carpeta completa `deska/margen`; habilita el acceso de agentes al panel. Esta es la carga original desde la carpeta local. |
| 0:30–1:00 | En el panel vacío, pulsa **Cargar ejemplo**. Señala la etiqueta **Datos de ejemplo · agentes simulados** y recorre presupuesto, servicios y propuestas. |
| 1:00–1:40 | Aprueba una propuesta y pulsa **Continuar con Gestor simulado**. Explica el cambio de estado y, si aparece, la guía como texto; la aprobación es manual y no se ejecuta una cancelación real. |
| 1:40–2:20 | En **Try an action**, ejecuta `obtener_panorama` con `{}`. Prueba `fijar_presupuesto` con `{"periodo":"mensual","monto_total":6500}`: el ejemplo protegido devuelve `conflict`. Los agentes pueden consultar y proponer, pero no aprobar por la persona. |
| 2:20–3:00 | Explica los límites: en el ejemplo el Gestor es simulado, no se consulta correo en este ensayo y el almacenamiento es local al panel. Los importes disponibles son estimaciones y pueden excluir servicios. La carga y las acciones en Deska requieren comprobarse en la aplicación; el simulador no acredita compatibilidad real. Como respaldo ejecuta `npm run demo:panel`, que usa un host en memoria y datos ficticios. |

## Flujo real (fuera del ensayo con ejemplo)

1. Retira el ejemplo. En **Detective: audita mis suscripciones**, pulsa **Copiar** o **Ofrecer a una tarea** y envíala a una tarea de Deska con Gmail autorizado. *Ofrecer* usa `deska.agent.offer` y solo propone: hay que pulsar *Send to task*. Si la copia falla, el texto queda seleccionado para Ctrl+C.
2. El panel crea propuestas automáticas por reglas (Estratega). Apruébalas o recházalas en la interfaz; ninguna acción MCP aprueba.
3. En **Gestor: gestiona mis aprobaciones**, copia u ofrece la instrucción. El agente llama a `reportar_resultado` con `listo_para_confirmar`; el panel muestra la guía del directorio como texto y la persona confirma en el sitio del servicio. Un servicio sin guía queda `aprobada` con `not_found`.

Con datos reales no aparece **Continuar con Gestor simulado**. `npm run demo:panel` recorre este flujo por MCP en el host simulado; la oferta y la copia reales deben comprobarse en Deska, que puede pedir recargar o volver a aprobar el panel por el permiso `clipboard-write`.

La demo termina sin borrar datos. Si la carga original falla o no hay un entorno aislado disponible, muestra solo el respaldo local.
