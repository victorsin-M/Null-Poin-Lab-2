# ADR-0011: Ejecución: guía con link como base; navegador de Deska como extra

- **Estado:** Aceptada
- **Fecha:** 2026-12-11
- **Origen:** Decisión del usuario

## Contexto

Casi ningún servicio ofrece una API para cancelar. Los agentes de Deska pueden manejar un navegador real con las sesiones iniciadas del usuario, y el usuario puede verlo y tomar el control. Con los datos reales hay una sola suscripción y ya es un plan con descuento, así que **no hay un objetivo natural de cancelación** en la demo.

## Decisión

- **Base:** un directorio JSON de 5 a 6 servicios (se redujo de los 20 previstos por las 13 horas) con enlace directo, pasos y fecha de «verificado».
- **Extra (si hay tiempo):** el agente navega en el navegador de Deska hasta el **último paso** y marca la acción como `listo_para_confirmar`. **El clic final lo confirma el usuario.** La demo nunca cancela algo real.
- Si falla en vivo, la guía con link y el video de respaldo son el plan B.

## Alternativas consideradas

| Alternativa | Motivo de descarte |
|---|---|
| Agente navegador para todos los servicios | Cada servicio cambia su flujo y se rompe seguido |
| Cancelar de verdad durante la demo | Se pierde un servicio real y no se puede repetir |
| Solo detectar y avisar | Se ve menos como «el agente hace el trabajo completo» |

## Consecuencias

- El Gestor ejecuta decisiones aprobadas en general (por ejemplo revisar el método de pago ante un pago fallido), no solo cancelaciones.
- Es lo primero que se recorta si vamos tarde. Ver ADR-0012.

## Referencias

DISENO.md §7, §10 y §11.
