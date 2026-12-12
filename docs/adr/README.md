# Registros de decisiones de arquitectura (ADR)

Cada ADR guarda **una decisión**, su contexto, las alternativas que se descartaron y sus consecuencias. Los ADR no se borran: si una decisión cambia, se crea uno nuevo y el anterior pasa a **Reemplazada**.

**Estados:** `Propuesta` (la formuló el asistente y el usuario no se opuso), `Aceptada` (decisión del usuario o verificada con pruebas), `Reemplazada`.

| # | Decisión | Estado |
|---|---|---|
| [0001](0001-web-como-panel-de-comunidad-de-deska.md) | Aplicación web empaquetada como panel de comunidad de Deska | Aceptada |
| [0002](0002-agentes-de-deska-razonan-sin-api-propia.md) | Los agentes de Deska razonan; la aplicación no llama a ningún LLM | Aceptada |
| [0003](0003-aprobacion-solo-desde-la-interfaz.md) | Aprobar, rechazar y deshacer solo existen en la interfaz | Propuesta |
| [0004](0004-autonomia-graduada.md) | Autonomía graduada: autónomo en lo reversible, un clic en lo irreversible | Aceptada |
| [0005](0005-gmail-via-conector-en-claude-code.md) | Gmail mediante el conector de Claude Code | Aceptada (verificada) |
| [0006](0006-frecuencia-declarada-y-observada.md) | Frecuencia declarada u observada | Propuesta |
| [0007](0007-datos-reales-con-plan-b-etiquetado.md) | Datos reales con plan B etiquetado | Aceptada |
| [0008](0008-salidas-estructuradas-y-sin-persistir-contenido.md) | Salidas estructuradas y sin persistir asuntos ni cuerpos | Propuesta |
| [0009](0009-nextjs-supabase-sin-autenticacion.md) | Next.js + Supabase, usuario único y sin autenticación | Aceptada / Propuesta |
| [0010](0010-presupuesto-con-monto-comprometido.md) | Presupuesto como total menos lo comprometido | Aceptada |
| [0011](0011-cancelacion-guia-con-link-y-navegador-como-extra.md) | Ejecución: guía con link y navegador como extra | Aceptada |
| [0012](0012-alcance-de-13-horas-y-orden-de-recorte.md) | Alcance de 13 horas y orden de recorte | Aceptada |
| [0013](0013-sin-chat-registro-de-acciones.md) | Sin chat; registro de acciones | Aceptada |
| [0014](0014-capa-adaptadora-del-panel.md) | Capa adaptadora del panel (histórica; ver ADR 0018) | Aceptada (con supuestos) |
| [0015](0015-habitos-recurrentes-con-umbral.md) | Hábitos recurrentes con umbral | Aceptada |
| [0016](0016-ciclo-de-vida-de-la-suscripcion.md) | Ciclo de vida de la suscripción: pedidos, vencimientos y fin de plan | Propuesta |
| [0017](0017-ciclo-planear-implementar-verificar.md) | Ciclo de planear, implementar y verificar | Aceptada |
| [0018](0018-panel-nativo-de-deska.md) | Panel nativo local de Deska | Implementada; recorrido manual pendiente |

## Plantilla

```markdown
# ADR-NNNN: Título en forma de decisión

- **Estado:** Propuesta | Aceptada | Reemplazada por ADR-XXXX
- **Fecha:** AAAA-MM-DD
- **Origen:** Decisión del usuario | Propuesta del asistente | Verificación

## Contexto
## Decisión
## Alternativas consideradas
## Consecuencias
## Referencias
```


