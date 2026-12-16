# Integración Ai-miku con Miku Host

## Estado actual

La categoría `host`, sus plugins y el cliente API están escritos en el repositorio Ai-miku. El backend de Miku Host tiene rutas y migración aditiva en código local, pero `0003_host_bot_integration.sql` aún no se aplicó a Neon y los endpoints no se desplegaron. Por eso, el flujo completo todavía no está operativo.

Las pruebas del cliente Ai-miku incluyen `node --test tests/host-client.test.js` (cinco pruebas aisladas con mocks); el backend también tiene pruebas `Fastify.inject` con PostgreSQL simulado. No se instaló ni arrancó Baileys, no se leyó la sesión de WhatsApp y no se probó Termux. Node 24 satisface el requisito `>=22` del proyecto, pero eso no confirma que dependencias nativas como canvas, wrtc, sharp, Puppeteer o FFmpeg funcionen en Android.

## Límites de seguridad

- Los comandos `host` son exclusivos del Owner y de conversaciones privadas. `owner-eval` y `owner-exec` quedan fuera de esta integración.
- Ai-miku usa HTTPS con una credencial API revocable. No accede a Neon, SQL, terminal ni shell.
- El token de integración se guarda localmente en `storage/host/credentials.json` con permisos `600`; `storage/` está excluido de Git.
- El bot gestiona cuentas Miku Host en el backend compartido; no usa los saldos LowDB locales de Ai-miku.
- `.hostuser` no crea la cuenta hasta recibir `CONFIRMAR` junto con el mismo usuario y nombre visibles. La contraseña temporal se envía al Owner en el chat privado del bot, pero WhatsApp puede conservar el mensaje o permitir reenviarlo; compártela solo por un canal seguro y elimina el mensaje cuando ya no se necesite.
- No pegues códigos, credenciales, QR ni sesiones en el chat o en archivos del repositorio.

## Enrolar cuando el backend esté desplegado

1. Inicia sesión en Miku Host como Owner y abre `Host Ai-miku` desde el panel Owner. Genera un código de enrolamiento. Se muestra una sola vez y vence en diez minutos.
2. En Termux, desde la carpeta raíz del repositorio Ai-miku, ejecuta `node scripts/host-enroll.js`.
3. Escribe el código cuando aparezca la solicitud de entrada oculta. No lo incluyas en el comando ni en el historial de shell.
4. El servidor consume el código una sola vez y devuelve una credencial que vence en un año. Si se pierde este Termux, revoca la credencial desde el panel y crea otra.

El cliente usa `MIKU_HOST_API_URL` solo si la API está en otro dominio. El valor predeterminado es `https://miku-host-api.onrender.com`.

## Comandos implementados en el código

- `.hoststatus`: consulta `GET /health`.
- `.hostuser <usuario> <nombre visible> CONFIRMAR`: tras revisar la vista previa/advertencia del primer uso, crea una cuenta `USER` y devuelve una contraseña temporal aleatoria en el chat privado del Owner. La cuenta exige cambiarla en el primer inicio; la contraseña queda expuesta al riesgo de historial y reenvío de WhatsApp.
- `.hostcredit <usuario> <cantidad> <motivo>`: solicita un grant de 1 a 10.000 MK. El ID de chat y mensaje genera una clave idempotente para evitar un segundo crédito al reintentar la misma solicitud.

Estos comandos requieren que la integración se despliegue, que la migración se aplique y que el bot se pruebe en Termux. No se deben describir como funcionales hasta verificar alta, primer cambio de contraseña, concesión y reintento idempotente con la cuenta dedicada del bot.
