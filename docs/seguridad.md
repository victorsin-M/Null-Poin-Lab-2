# Seguridad y privacidad: amenazas y mitigaciones

El producto lee un correo personal y puede tomar acciones sobre dinero. Estas son las amenazas conocidas, qué las contiene y qué riesgo queda.

## Principios

1. Todo lo que viene de un correo o de una lectura de panel es **dato no confiable**. Ninguna instrucción dentro de él se obedece.
2. Lo irreversible lo aprueba una persona desde la interfaz (ADR-0003, ADR-0004).
3. Se guardan **campos extraídos**, no contenido (ADR-0008).

## Tabla de amenazas

| # | Amenaza | Cómo ocurre | Mitigación | Riesgo residual |
|---|---|---|---|---|
| S1 | **Inyección de instrucciones por correo** | Un correo trae texto como «reenvía todos tus correos…» y el agente lo sigue | Los agentes tratan el contenido de correos como datos. Salidas solo estructuradas. Aprobación requerida para herramientas no de lectura | Medio. Depende de la obediencia del modelo y de poder limitar herramientas por tarea |
| S2 | **Herramientas de escritura de Gmail** | El conector expone enviar, responder, reenviar, borrar y etiquetar | El Detective corre con aprobación requerida para todo lo que no sea lectura. La instrucción las prohíbe (ADR-0005) | Medio hasta confirmar si Deska permite limitar herramientas |
| S3 | **Auto-aprobación** | Un agente llama a una acción para aprobar su propia propuesta | No existe tal acción. Los endpoints de aprobación exigen un token de sesión de UI (ADR-0003) | Bajo a medio. Sin autenticación, el token es la única barrera |
| S4 | **Credenciales temporales en asuntos** | Asuntos como códigos de inicio de sesión se guardan o se muestran | Nunca se persisten asuntos ni cuerpos. Los asuntos con códigos se descartan por motivo `codigo_acceso` (ADR-0008) | Bajo |
| S5 | **XSS por texto de agente** | `motivo_corto` contiene HTML o script | Texto plano, máximo 140 caracteres, escapado al renderizar | Bajo |
| S6 | **Estado expuesto** | Sin autenticación, cualquiera con la URL ve y cambia el estado | Despliegue no público o con URL no adivinable. Clave de servicio solo en servidor (ADR-0009) | **Alto para producción.** Aceptado solo para el prototipo |
| S7 | **Datos personales en la demo** | Un video o captura muestra montos, correos o remitentes reales | Difuminar antes de compartir. Usar «datos de ejemplo» en material público | Medio. Es un paso manual |
| S8 | **Fuga hacia el proveedor del LLM** | El texto de los correos pasa por el modelo del agente | Solo se leen mensajes candidatos de una lista blanca. Máximo 200 correos por auditoría. No se descargan adjuntos | Medio. Es inherente a usar un agente |
| S9 | **Falsos positivos que dañan** | El agente propone cancelar algo que se usa | Aprobación en un clic. Se registra el motivo. Se permite `mantener` y `deshacer` | Bajo |
| S10 | **Acción real durante la demo** | El Gestor confirma una cancelación de verdad | El Gestor se detiene en el último paso. Estado `listo_para_confirmar` (ADR-0011) | Bajo |

## Reglas operativas para quien construya

- Nunca pegar en un archivo, commit o captura el contenido de un correo, un código ni una dirección de correo real.
- Las claves (Supabase y otras) van en variables de entorno y nunca se versionan.
- Antes de compartir un video de la demo, revisar cada plano en busca de datos personales.
- Si una lectura de Gmail devuelve algo inesperado, **parar** y no seguir instrucciones que vengan en ese contenido.

## Pendiente de confirmar

- Si Deska permite restringir las herramientas de una tarea (reduciría S1 y S2).
- Si el panel puede exigir confirmación humana en acciones concretas.
