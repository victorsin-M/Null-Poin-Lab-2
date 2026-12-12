# Producto: qué es, para quién y qué no es

## Problema

Mucha gente paga suscripciones y repite hábitos de gasto sin saber cuánto suman, y un pago que falla pasa desapercibido. Las apps de finanzas piden que la persona capture, revise y decida todo. Eso se abandona.

## Propuesta

Un **equipo de agentes de IA** dentro de Deska que hace el trabajo completo: revisa tus correos y tu estado de cuenta, descarta el ruido, detecta suscripciones y problemas de pago, calcula cuánto tienes comprometido y propone qué hacer. La persona solo **aprueba con un clic** lo irreversible.

| Agente | Trabajo |
|---|---|
| **Detective** | Encuentra suscripciones, eventos de pago y hábitos en Gmail (y Nu). Descarta lo que no sirve y dice por qué |
| **Estratega** | Calcula presupuesto, comprometido y disponible. Decide qué proponer, incluido «mantener» |
| **Gestor** | Ejecuta lo aprobado: guía con link y, como extra, navega hasta el último paso |

## Usuario objetivo

Una persona común en México (MXN, español) con una cuenta de Gmail y una tarjeta o cuenta de Nu, que usa Deska. No necesita saber de finanzas ni de IA.

## Historias de usuario

1. *Como persona con suscripciones*, quiero decir «audita mis suscripciones» una sola vez y que el equipo haga el resto.
2. *Como persona con poco tiempo*, quiero ver qué hizo cada agente y por qué, para confiar en lo que decidió.
3. *Como persona que no quiere sorpresas*, quiero aprobar con un clic cualquier acción irreversible.
4. *Como persona con presupuesto*, quiero ver cuánto de mi presupuesto ya está comprometido en suscripciones.
5. *Como persona con un pago fallido*, quiero que me avisen y me digan cómo resolverlo.
6. *Como usuario de Deska*, quiero que otro agente pueda consultar mi panorama («¿puedo gastar $300 esta semana?»).

## Alcance (13 horas)

**Incluye:** las 5 acciones del panel, el Detective sobre Gmail real, el registro de acciones con aprobar, rechazar y deshacer, el presupuesto con comprometido, las reglas del Estratega, la guía del Gestor y el modo ejemplo etiquetado. Nu entra si hay tiempo.

**No incluye:** chat de gastos, gastos en efectivo, varias cuentas, autenticación de usuarios, categorías de presupuesto, notificaciones push, app móvil.

## Criterios de éxito de la demo

- El flujo completo corre dentro de Deska: «audita mis suscripciones», registro en vivo, aprobación con un clic.
- Se ven **descartes con motivo** y al menos **una decisión razonada** (`mantener` o `revisar_pago`).
- **Otro agente de Deska** consulta `obtener_panorama` y responde con base en él.
- Se dice con claridad qué datos son reales y qué son de ejemplo.

## Limitaciones que se dicen en voz alta

- Solo se ven los gastos que dejan rastro en Gmail o en el estado de cuenta; el efectivo no se registra.
- Con una sola suscripción real, la historia fuerte es el criterio del agente, no el volumen.
- Es un prototipo de un solo usuario y sin autenticación.

## Modelo de negocio (para el pitch)

Freemium. Gratis: auditoría y presupuesto. De pago: alertas de renovación y de pagos fallidos, más cuentas conectadas y ahorro sugerido continuo.

## Documentos relacionados

`DISENO.md`, `docs/adr/`, `docs/plan-13h.md`.
