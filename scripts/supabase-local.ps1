param(
 [Parameter(Mandatory=$true, Position=0)][ValidateSet('configurar','cifrar','humo','migrar','demo')][string]$Comando,
 [string]$ProjectRef, [string]$PoolerHost, [string]$Confirmar
)
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
$archivo = Join-Path (Get-Location) '.env.supabase.local'
$cifrado = "$archivo.dpapi"
Add-Type -AssemblyName System.Security
$entropia = [Text.Encoding]::UTF8.GetBytes('panel-supabase-local-v1')
function Proteger([string]$texto) {
 [Security.Cryptography.ProtectedData]::Protect([Text.Encoding]::UTF8.GetBytes($texto), $entropia, [Security.Cryptography.DataProtectionScope]::CurrentUser)
}
function Abrir([byte[]]$bytes) {
 [Text.Encoding]::UTF8.GetString([Security.Cryptography.ProtectedData]::Unprotect($bytes, $entropia, [Security.Cryptography.DataProtectionScope]::CurrentUser))
}
function Validar([string]$texto) {
 $valores = @{}
 foreach ($linea in ($texto -split "`r?`n")) {
  if ($linea -eq '') { continue }
  if ($linea -cnotmatch '^(PANEL_DB|PANEL_PG_URL|PANEL_PG_SCHEMA|PANEL_PG_CA)=(.*)$' -or $valores.ContainsKey($Matches[1])) { throw 'configuracion_invalida' }
  $valores[$Matches[1]] = $Matches[2]
 }
 if ($valores['PANEL_DB'] -cne 'postgres' -or $valores['PANEL_PG_SCHEMA'] -cne 'margen_ejemplo' -or $valores['PANEL_PG_URL'] -cnotmatch '^postgres(ql)?://[^\s]+$') { throw 'configuracion_invalida' }
 try { $uri = [Uri]$valores['PANEL_PG_URL']; if (!$uri.IsAbsoluteUri -or !$uri.Host) { throw 'invalid' } } catch { throw 'configuracion_invalida' }
 return $valores
}
function Guardar([string]$texto) {
 $sid = [Security.Principal.WindowsIdentity]::GetCurrent().User
 $acl = New-Object Security.AccessControl.FileSecurity
 $acl.SetOwner($sid); $acl.SetAccessRuleProtection($true,$false)
 $acl.AddAccessRule((New-Object Security.AccessControl.FileSystemAccessRule($sid,'FullControl','Allow')))
 $temporal = Join-Path (Get-Location) ('.supabase-' + [Guid]::NewGuid().ToString('N') + '.tmp')
 $stream = $null
 try {
  $bytes = Proteger $texto
  $stream = [IO.File]::Create($temporal, 4096, [IO.FileOptions]::None, $acl)
  $stream.Write($bytes,0,$bytes.Length); $stream.Dispose(); $stream = $null
  if ((Abrir ([IO.File]::ReadAllBytes($temporal))) -cne $texto) { throw 'error_local' }
  Move-Item -LiteralPath $temporal -Destination $cifrado -Force
 } finally { if ($stream) { $stream.Dispose() }; if (Test-Path -LiteralPath $temporal) { Remove-Item -LiteralPath $temporal -Force } }
}
try {
 if ($Comando -eq 'cifrar') {
  if (Test-Path -LiteralPath $cifrado) { throw 'ya_cifrada' }
  if (!(Test-Path -LiteralPath $archivo)) { throw 'configuracion_ausente' }
  $texto = [IO.File]::ReadAllText($archivo); $null = Validar $texto
  Guardar $texto
  Remove-Item -LiteralPath $archivo -Force
  Write-Output 'cifrado'; exit 0
 }
 if ($Comando -eq 'configurar') {
  if ($ProjectRef -cnotmatch '^[a-z0-9]{1,40}$' -or $PoolerHost -cnotmatch '^[a-z0-9.-]+$' -or $PoolerHost -notmatch '\.') { throw 'parametros_invalidos' }
  if (Test-Path -LiteralPath $archivo) { throw 'configuracion_sin_cifrar' }
  Add-Type -AssemblyName System.Windows.Forms
  if ((Test-Path -LiteralPath $cifrado) -and [Windows.Forms.MessageBox]::Show('Ya existe la configuracion. Sobrescribir?', 'Confirmar', 'YesNo', 'Question') -ne 'Yes') { exit 1 }
  $form = New-Object Windows.Forms.Form
  $form.Text = 'Configurar conexion'; $form.Width = 400; $form.Height = 150; $form.StartPosition = 'CenterScreen'
  $label = New-Object Windows.Forms.Label; $label.Text = 'Contrasena:'; $label.Left = 15; $label.Top = 20; $label.Width = 100
  $password = New-Object Windows.Forms.TextBox; $password.Left = 120; $password.Top = 17; $password.Width = 245; $password.UseSystemPasswordChar = $true
  $guardar = New-Object Windows.Forms.Button; $guardar.Text = 'Guardar'; $guardar.Left = 270; $guardar.Top = 55; $guardar.DialogResult = [Windows.Forms.DialogResult]::OK
  $form.Controls.AddRange(@($label,$password,$guardar)); $form.AcceptButton = $guardar
  if ($form.ShowDialog() -ne [Windows.Forms.DialogResult]::OK -or !$password.Text) { $form.Dispose(); exit 1 }
  $clave = [Uri]::EscapeDataString($password.Text); $password.Clear(); $form.Dispose()
  $texto = "PANEL_DB=postgres`nPANEL_PG_URL=postgresql://postgres.$ProjectRef`:$clave@$PoolerHost`:5432/postgres`nPANEL_PG_SCHEMA=margen_ejemplo`n"
  $null = Validar $texto; Guardar $texto; $clave = $null; $texto = $null
  Write-Output 'configurado'; exit 0
 }
 if (Test-Path -LiteralPath $archivo) { throw 'configuracion_sin_cifrar' }
 if (!(Test-Path -LiteralPath $cifrado)) { throw 'configuracion_ausente' }
 if ($Comando -eq 'migrar' -and $Confirmar -cne 'margen_ejemplo') { throw 'confirmacion_invalida' }
 try { $valores = Validar (Abrir ([IO.File]::ReadAllBytes($cifrado))) } catch { throw 'configuracion_invalida' }
 Remove-Item Env:PANEL_DB, Env:PANEL_PG_URL, Env:PANEL_PG_SCHEMA, Env:PANEL_PG_TLS, Env:PANEL_PG_CA, Env:NODE_EXTRA_CA_CERTS, Env:PANEL_UI_SECRET -ErrorAction SilentlyContinue
 $env:PANEL_DATOS_REALES = '0'
 $ca = Join-Path (Get-Location) '.env.supabase-ca.crt'
 $caLocal = $false
 if (Test-Path -LiteralPath $ca -PathType Leaf) {
  $info = Get-Item -LiteralPath $ca
  if ($info.Length -gt 0 -and $info.Length -lt 65536) {
   $pem = [IO.File]::ReadAllText($ca)
   if ($pem -match '(?s)-----BEGIN CERTIFICATE-----\s*[A-Za-z0-9+/=\s]+-----END CERTIFICATE-----') { $caLocal = $true }
  }
 }
 if ($caLocal) { $env:NODE_EXTRA_CA_CERTS = $ca; Write-Output 'ca_local' } else { Write-Output 'ca_sistema' }
 $tsx = Join-Path (Get-Location) 'node_modules/tsx/dist/cli.mjs'
 $next = Join-Path (Get-Location) 'node_modules/next/dist/bin/next'
 if ($Comando -eq 'demo') {
  & node $next build
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
 }
 foreach ($nombre in $valores.Keys) { [Environment]::SetEnvironmentVariable($nombre, $valores[$nombre], 'Process') }
 if ($Comando -eq 'humo') { & node $tsx scripts/humo-servidor.ts; exit $LASTEXITCODE }
 if ($Comando -eq 'migrar') { & node $tsx scripts/migrar-servidor.ts --confirmar $Confirmar; exit $LASTEXITCODE }
 $aleatorio = New-Object byte[] 32; $rng = [Security.Cryptography.RandomNumberGenerator]::Create(); try { $rng.GetBytes($aleatorio) } finally { $rng.Dispose() }
 $env:PANEL_UI_SECRET = ([BitConverter]::ToString($aleatorio)).Replace('-','').ToLowerInvariant()
 & node $next start --hostname 127.0.0.1
 exit $LASTEXITCODE
} catch { $permitidos = @('parametros_invalidos','configuracion_ausente','confirmacion_invalida','configuracion_invalida','ya_cifrada','configuracion_sin_cifrar'); if ($permitidos -contains $_.Exception.Message) { [Console]::Error.WriteLine($_.Exception.Message) } else { [Console]::Error.WriteLine('error_local') }; exit 1 }
