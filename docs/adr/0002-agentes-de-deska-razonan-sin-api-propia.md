# ADR-0002: Los agentes de Deska razonan; la aplicación no llama a ningún LLM

- **Estado:** Aceptada
- **Fecha:** 2026-12-11
- **Origen:** Decisión del usuario

## Contexto

El equipo no tiene una API de LLM ni créditos. Sí tiene Deska Pro, con agentes de Claude y Codex. El tema pide que los agentes hagan el trabajo completo.

## Decisión

El razonamiento lo hacen **agentes de Deska** que usan las acciones del panel. El código de la aplicación **no contiene llamadas a un LLM** ni claves de API. El panel guarda el estado y expone acciones. Las instrucciones de los agentes viven en `docs/prompts-agentes.md`.

## Alternativas consideradas

| Alternativa | Motivo de descarte |
|---|---|
| Backend propio con API key | Exige conseguir créditos y gestionar claves |
| Modelo local (Ollama) | Extrae mal los PDF y es lento |
| Mixto (backend para extracción, Deska para decidir) | Demasiada complejidad para una persona y 13 horas |

## Consecuencias

- Costo de LLM cero para el producto.
- La lógica del producto vive en **instrucciones de agente + reglas deterministas** del Estratega, no en servicios.
- Depende de que el agente esté disponible en la cuenta del usuario.
- Según la herramienta de Deska, después de una lectura de panel la tarea del agente queda en modo «pedir aprobación». Por eso hay **una sola lectura** (`obtener_panorama`) que devuelve todo lo necesario.

## Referencias

DISENO.md §4 y §6. ADR-0005.
