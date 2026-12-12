# Contrato del backend para la interfaz C

`GET /api/panel` contiene solo las cinco acciones para agentes. `POST /api/panel/obtener_panorama` con `{}` devuelve el panorama; `presupuestos` contiene todas las filas propuestas y aprobadas, `presupuesto` es el cálculo vigente, y `acciones` incluye rechazadas para permitir deshacer. No incluye evidencia. Las cantidades son números.

La página obtiene `GET /api/ui/token` desde el mismo origen (cabecera `Origin` del mismo origen o `Sec-Fetch-Site: same-origin`), sin caché. Respuesta `{token}`; caduca a los 15 minutos. Renueva el token ante 403. Cada mutación siguiente exige `Origin` del mismo origen y cabecera `x-token-ui: <token>`; sin ellas responde 403. Para producción configure `PANEL_UI_SECRET` con al menos 32 bytes aleatorios, idéntico y persistente para todos los procesos y rutas Next. Salvo en modo real, sin esa configuración la emisión responde 503; reiniciar o rotar el secreto invalida sesiones. En desarrollo se genera uno por proceso.

- `POST /api/ui/bootstrap`: `{ok:true, creado:boolean, modo:"demo"|"real"}`. Llamar al iniciar una visita; solo carga demo en una base vacía, jamás sobrescribe una base existente.
- `POST /api/ui/ejemplo`: carga el mismo ejemplo; responde 409 si hay otros datos. Repetirlo es idempotente.
- `DELETE /api/ui/ejemplo`: limpia exclusivamente datos etiquetados como ejemplo; responde 409 en otro caso. Para reconstruirlos llamar después a bootstrap.
- `POST /api/ui/acciones/{id}/{decision}`: decisiones `aprobar`, `rechazar`, `deshacer`; devuelve `{ok:true,estado,revision}`. Aprobar/rechazar parte de pendiente; deshacer parte de aprobada, rechazada o listo_para_confirmar. Un segundo tope activo del mismo hábito produce 409.
- `POST /api/ui/presupuesto/aprobar`: aprueba la propuesta, devuelve `{ok:true,revision}` y responde 409 si no existe.
- `POST /api/ui/gestor`: cuerpo JSON `{ "accion_id": "uuid" }`; requiere acción aprobada. Devuelve `{ok:true,estado,guia}`. Para un servicio del directorio devuelve `listo_para_confirmar` y `guia` con `nombre_norm`, `enlace_guia`, `pasos`, `verificado`; para los demás devuelve `ejecutada` y `guia:null`. El enlace siempre corresponde al objetivo y proviene exclusivamente del directorio. Es una simulación: no efectúa llamadas externas ni cambios en servicios.

Las rutas de mutación devuelven `{ok:false,error:'prohibido'}` con 403, `{ok:false,error:'conflicto'}` con 409 para transición o datos incompatibles, o `{ok:false,error:'error'}` con 500. El panorama expone `datos: 'ejemplo'|'reales'|null`. Muestre «datos de ejemplo» y «agentes simulados» cuando corresponda. Las entradas explícitas de simulación en el registro llevan `[simulado]`; los resultados del Gestor son simulados también con datos reales.


En modo real (`PANEL_DATOS_REALES=1`), bootstrap devuelve `modo: "real"` y `creado: false`; las operaciones del ejemplo devuelven 409. En demo devuelve `modo: "demo"`. `npm run real` inicia en loopback con secreto aleatorio por ejecución. Las rutas POST del panel y de prueba rechazan Origin ajeno y Sec-Fetch-Site cross-site o same-site cuando no hay Origin; clientes locales sin cabeceras siguen admitidos. El Gestor y su guía se identifican como simulados.

En modo real una base marcada como ejemplo produce 409 en las rutas UI y `entrada_o_estado_invalido` en el adaptador; en demo sucede igual con una base marcada como reales. El adaptador no escribe en una base de ejemplo. Las operaciones de ejemplo en modo real responden 409 sin abrir la base.

`GET /api/ui/notas` solo en modo real devuelve notas manuales sin confirmar desde `.data/notas-privadas.json`, sin usar la base; exige token UI y origen local del mismo origen. Se sirve mediante el servidor real en loopback, sin caché. No alimenta presupuesto, estado ni propuestas. Si falta el archivo devuelve una lista vacía y si es inválido responde 500 sin detalles. El importador `npx tsx scripts/importar-notas.ts` acepta JSON por stdin y crea el archivo una sola vez, con permisos del usuario actual en Windows; no reemplaza archivos existentes.
