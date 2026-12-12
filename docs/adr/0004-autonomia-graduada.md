# ADR-0004: Autonomía graduada: autónomo en lo reversible, un clic en lo irreversible

- **Estado:** Aceptada
- **Fecha:** 2026-12-11
- **Origen:** Decisión del usuario

## Contexto

El tema pide un agente que «decida de verdad» y no un chat donde el usuario decide todo. Pero un agente que actúa sin control puede cancelar algo que el usuario sí usa, o ser engañado por un correo malicioso.

## Decisión

| Tipo | Ejemplos | Quién decide |
|---|---|---|
| **Reversible** | Registrar hallazgos, clasificar, descartar, calcular, proponer, redactar guías | El agente, solo |
| **Irreversible o con dinero** | Cancelar, cambiar de plan, enviar cualquier mensaje, confirmar un paso en un servicio | El agente prepara todo y el usuario aprueba con **un clic** |

Se siente como «decidió por mí» y el usuario solo confirma. Una decisión de **no actuar** (por ejemplo `mantener`) también es una decisión del agente y se muestra con su motivo.

## Alternativas consideradas

| Alternativa | Motivo de descarte |
|---|---|
| Totalmente autónomo | Un error o una inyección causa daño real y no se puede repetir la demo |
| Solo recomienda | Contradice el tema del hackathon |

## Consecuencias

- Hace falta una interfaz de aprobación clara. Ver ADR-0003 y ADR-0013.
- `fijar_presupuesto` queda como propuesta si ya existe un presupuesto aprobado.

## Referencias

DISENO.md §2 y §7.
