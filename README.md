# JALP Security

Sitio web y tienda online de JALP Security (Rosario). Next.js 16 y React 19.

Páginas públicas: `/`, `/servicios`, `/servicios/alarmas`, `/contacto`, `/nosotros`, `/preguntas-frecuentes` y la landing para anuncios `/alarmas-para-casa`.

Tienda, solo para clientes con acceso aprobado: `/equipos` y `/equipos/[id]` (catálogo), `/cuenta` (ingreso y pedidos del cliente), `/cuenta/solicitar` (pedido de acceso), `/cuenta/recuperar` (contraseña olvidada), `/cuenta/contrasena` (enlaces de activación y recuperación), `/checkout` (finalizar compra), `/pedido/[id]` (estado del pedido y datos para transferir) y `/admin` (panel de pedidos).

## Desarrollo local

Requiere Node 20.9 o superior.

```powershell
npm ci
```

```powershell
npm run dev
```

La web queda en http://localhost:3000.

Para probar la tienda, copiá `.env.example` como `.env.local` y completá al menos `DATABASE_URL` y `ADMIN_PASSWORD`.

```powershell
npm test
```

Las pruebas de acceso a la tienda usan una base Postgres aparte (el nombre tiene que terminar en `_test`) y la versión compilada. No envían correos ni llaman a Mercado Pago o Smartock.

```powershell
npm run build
```

```powershell
$env:TEST_DATABASE_URL = "postgres://usuario:clave@localhost:5432/jalp_test"; npm run test:access
```

## Tienda

- **Productos y stock**: se leen de la API propia de Smartock (`SMARTOCK_API_KEY`) y se actualizan cada 5 minutos, o al instante si en Smartock se carga el webhook de stock con la URL `https://<dominio>/api/smartock` y su secreto va en `SMARTOCK_WEBHOOK_SECRET`. Sin la key, se muestran los productos de `app/content.ts`. La integración está en `app/catalog.ts`: ahí se deducen la categoría y el dibujo a partir del nombre, porque Smartock no los informa. Un producto sin precio o sin stock se muestra como «A pedido».
- **Ventas en Smartock**: cuando un pedido queda pagado, se crea en Smartock y se descuenta el stock. Si un pedido pagado se cancela, el stock vuelve a Smartock. Si el registro falla, el panel muestra el botón «Registrar venta en Smartock».
- **Pedidos**: se guardan en Postgres (`DATABASE_URL`). La tabla se crea sola la primera vez.
- **Mercado Pago** (Checkout Pro): con `MP_ACCESS_TOKEN`. En Mercado Pago → Tus integraciones → Webhooks, configurá la URL `https://<dominio>/api/mercadopago` con el evento «Pagos» y copiá la clave secreta en `MP_WEBHOOK_SECRET`. El pedido pasa a «Pagado» solo cuando Mercado Pago confirma el pago y el importe.
- **Transferencia**: con `TRANSFER_ALIAS` o `TRANSFER_CBU` (y titular, CUIT y banco). El cliente recibe los datos por correo y en la página del pedido. El pedido queda «Esperando transferencia» hasta que se aprueba en `/admin`.
- **Acceso a la tienda**: los productos, los precios y la compra son solo para clientes aprobados. Cada página y acción de la tienda lo comprueba en el servidor con `storeCustomer` o `requireStoreCustomer` (`app/customers.ts`); si agregás una que muestre productos, tiene que hacer lo mismo.
- **Solicitudes**: el cliente completa sus datos en `/cuenta/solicitar`. Qué se pide y qué es obligatorio está en `requestRules` (`app/access-rules.ts`). El aviso llega a `ADMIN_EMAIL`.
- **Usuarios del e-commerce** (`/admin` → Usuarios del e-commerce): se aprueban o rechazan solicitudes, y se suspenden o reactivan accesos. Al aprobar, el cliente recibe un enlace para crear su contraseña, que vale 72 horas y un solo uso; «Reenviar invitación» anula el anterior. Los clientes registrados antes de las solicitudes quedan pendientes, con sus datos y pedidos.
- **Contraseñas y sesiones**: las contraseñas se guardan con scrypt y las sesiones duran 30 días. Los intentos repetidos se limitan en `app/limits.ts`.
- **Panel** `/admin`: entrás con tu nombre, que queda registrado en las aprobaciones, y con `ADMIN_PASSWORD`. Desde ahí se aprueban transferencias, se marcan pedidos como enviados o listos para retirar y se cancelan. Cada cambio le envía un correo al cliente.
- **Correos**: por SMTP (`SMTP_*`, `MAIL_FROM`). Plantillas en `app/mail.ts`: solicitud recibida, activar la cuenta, acceso habilitado, recuperar contraseña, datos para transferir, pago confirmado, pedido enviado o listo para retirar, y pedido cancelado. Además, cada venta y cada solicitud nueva avisa a `ADMIN_EMAIL`. Sin SMTP, los correos solo se registran en la consola.

El costo de envío se coordina aparte con el cliente: no se cobra en la web.

## Despliegue

En Vercel: importar este repositorio, crear una base Postgres (por ejemplo Neon, desde el Marketplace de Vercel) y cargar las variables de `.env.example` en Settings → Environment Variables. Después de cambiar variables, volvé a desplegar.

En el VPS: ver [`DEPLOY_VPS.md`](DEPLOY_VPS.md).

En un servidor propio con Node:

```powershell
npm ci
```

```powershell
npm run build
```

```powershell
npm start
```

## Contenido

- Datos de contacto, menú, productos, servicios y preguntas frecuentes: `app/content.ts`.
- Los formularios de contacto no envían nada a un servidor: abren un borrador en la aplicación de correo de quien visita la web.
