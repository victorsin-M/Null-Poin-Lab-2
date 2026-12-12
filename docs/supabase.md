# PostgreSQL opcional

En Windows PowerShell 5.1, desde la raiz, configure el Session Pooler con los valores de coordinacion:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/supabase-local.ps1 configurar -ProjectRef <project-ref> -PoolerHost <host-del-pooler>
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/supabase-local.ps1 humo
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/supabase-local.ps1 migrar -Confirmar margen_ejemplo
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/supabase-local.ps1 demo
```

El formulario solicita la contrasena enmascarada. La configuracion queda cifrada con DPAPI para la cuenta Windows actual en `.env.supabase.local.dpapi`; no la comparta ni versione. Para migrar una configuracion anterior en texto plano, ejecute `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/supabase-local.ps1 cifrar`. Se valida y comprueba el cifrado antes de eliminar el original. Si permanecen ambos archivos, los comandos de conexion informan `configuracion_sin_cifrar`.

El asistente usa el puerto 5432 y el esquema fijo `margen_ejemplo`. La demo usa datos sinteticos, un secreto aleatorio y escucha en 127.0.0.1; acepta `PORT` opcional. Detengala con Ctrl+C. Use una base y un esquema dedicados a datos sinteticos. La conexion y el secreto se asignan al proceso servidor, despues de compilar.

TLS verifica el certificado con las raices de Node. Si existe `.env.supabase-ca.crt` con un certificado PEM de menos de 64 KB, el asistente lo agrega automaticamente a las raices e informa `ca_local`; de otro modo informa `ca_sistema`. `PANEL_PG_CA` permite especificar una CA para PostgreSQL. Si la CA del dashboard no valida el certificado del Session Pooler, no desactive TLS; contacte a coordinacion. El humo informa `tls_ok` y `esquema_pendiente` o `migrado`; un fallo produce un codigo sin detalles de conexion.

PostgreSQL no admite `PANEL_DATOS_REALES=1`. Para pruebas locales solamente, `PANEL_PG_TLS=0` permite TCP sin TLS en loopback; nunca se acepta `sslmode=disable`.
