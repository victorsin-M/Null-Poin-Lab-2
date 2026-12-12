# ADR-0001: Aplicación web empaquetada como panel de comunidad de Deska

- **Estado:** Aceptada
- **Fecha:** 2026-12-11
- **Origen:** Decisión del usuario y requisito del hackathon

## Contexto

El tema del hackathon pide un producto que una persona común pueda usar, donde uno o varios agentes de IA hagan un trabajo completo por ella. Además pide integrar el producto como *community panel* de Deska, y suma puntos si otros agentes pueden usar sus acciones. Una app móvil nativa llevaría demasiado tiempo para un hackathon de 13 horas.

## Decisión

Construimos una **aplicación web (Next.js)** que se empaqueta e instala como **panel de comunidad de Deska** y expone **acciones** que otros agentes de Deska pueden invocar.

## Alternativas consideradas

| Alternativa | Motivo de descarte |
|---|---|
| App móvil nativa | Excede el tiempo disponible y no cumple el requisito del panel |
| Web independiente fuera de Deska | No cumple el requisito de integración |

## Consecuencias

- No se pueden capturar notificaciones del celular. La entrada de datos es Gmail y el estado de cuenta.
- El panel debe funcionar **sin ventana visible**: Deska arranca la página en segundo plano.
- El formato de empaquetado del panel es desconocido. Ver ADR-0014.

## Referencias

DISENO.md §1 y §4.
