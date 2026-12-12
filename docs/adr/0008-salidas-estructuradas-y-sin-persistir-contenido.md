# ADR-0008: Salidas estructuradas y nunca persistir asuntos ni cuerpos de correos

- **Estado:** Propuesta (sin objeción del usuario)
- **Fecha:** 2026-12-11
- **Origen:** Propuesta del asistente, reforzada por lo encontrado en los datos reales

## Contexto

- Las lecturas de un panel se entregan al agente como **dato no confiable**, y los correos también lo son. Texto libre es un vector de inyección de instrucciones.
- Entre los asuntos de correos reales hay **códigos de inicio de sesión de un solo uso** (por ejemplo «Tu código de inicio de sesión de …: 123456»). Guardar asuntos significaría guardar credenciales temporales.

## Decisión

1. Las acciones del panel aceptan y devuelven **enums, números, fechas y nombres normalizados**.
2. El único texto libre es `motivo_corto` (máximo 140 caracteres), que se muestra como **texto plano** y nunca como HTML.
3. **Nunca se persisten asuntos ni cuerpos de correos.** Solo campos extraídos, ids de mensaje y fechas como evidencia.
4. Los descartes se guardan con un **código de motivo** (`marketing`, `unico`, `codigo_acceso`, `aviso_cuenta`, `personal`, `no_recurrente`) y un conteo.
5. Los agentes tratan cualquier instrucción dentro de un correo como texto sin autoridad.

## Alternativas consideradas

| Alternativa | Motivo de descarte |
|---|---|
| Guardar el asunto como evidencia | Puede contener códigos o datos personales |
| Texto libre largo en las acciones | Aumenta la superficie de inyección |

## Consecuencias

- Hace falta validar las entradas en el servidor (esquemas estrictos).
- La evidencia solo permite *volver a buscar* el correo por id; no reproduce su contenido.

## Referencias

DISENO.md §6 y §9. `docs/seguridad.md`.
