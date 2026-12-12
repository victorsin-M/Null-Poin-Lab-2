# Preguntas para los organizadores del hackathon

Lista lista para enviar, ordenada por cuánto cambiaría el plan una respuesta. **P0** bloquea trabajo, **P1** cambia el diseño, **P2** son datos de contexto.

## P0: bloquean la construcción

1. **Formato del panel.** ¿Cómo se declara y se empaqueta un panel de comunidad (manifiesto, URL, registro de acciones desde la página o desde un servidor MCP)? ¿Hay una plantilla o un ejemplo?
2. **Instalación y prueba.** ¿Cómo se instala un panel en mi Deska para probarlo antes de entregar? ¿Puede cargarse desde `localhost` o debe estar desplegado?
3. **Entrega.** ¿Qué se entrega exactamente (repositorio, enlace, panel publicado) y **cuál es la fecha y hora límite**?

## P1: cambian el diseño

4. **Acciones usadas por otros agentes.** ¿Cualquier agente de Deska puede llamar las acciones de mi panel? ¿Piden aprobación extra al usuario?
5. **Restringir herramientas por tarea.** ¿Se puede limitar qué herramientas puede usar una tarea (por ejemplo, solo lectura en Gmail)?
6. **Lanzar agentes desde el panel.** ¿Un panel puede iniciar tareas de agente, o solo las puede iniciar el usuario?
7. **Estado.** ¿La página del panel puede guardar estado propio (por ejemplo IndexedDB) y compartirlo con sus acciones, o las acciones corren en otro lugar?
8. **Aprobación humana.** ¿Existe una forma nativa de pedir confirmación humana para ciertas acciones?

## P1: criterios

9. **Criterios de evaluación y pesos** (innovación, impacto, demo, técnica, uso de Deska).
10. **¿Se evalúa con la Deska del jurado o con la mía?** Si es la del jurado, ¿cómo conectan su Gmail?

## P2: contexto

11. ¿Hay reglas sobre usar **cuentas personales reales** (Gmail, banco) en la demo?
12. ¿Hay **créditos** o cuentas de algún proveedor para el evento?
13. ¿Pueden usar Codex con Gmail? Hoy el plugin de Gmail de Codex aparece habilitado pero no instalado.
14. ¿Hay un formato o duración obligatoria para la demo (por ejemplo, 3 minutos)?

## Qué haremos con cada respuesta

| Pregunta | Si la respuesta es… | Entonces… |
|---|---|---|
| 1, 2 | No se puede probar localmente | Planear el despliegue desde la hora 1 |
| 4 | Piden aprobación extra | Reducir el número de acciones llamadas en la demo |
| 5 | Sí se puede limitar | Quitar el riesgo S2 de `docs/seguridad.md` |
| 6 | El panel puede lanzar tareas | Añadir un botón «Auditar» en la interfaz |
| 10 | Es la Deska del jurado | Preparar el modo ejemplo como camino principal |
