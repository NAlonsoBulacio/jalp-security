# La tienda en el VPS

Este repositorio es público: la IP, el puerto SSH y los datos del servidor están en `/var/www/jalp/LEEME.md`, dentro del VPS. Acá van como `<ip>` y `<puerto>`.

## Qué hay instalado

| Parte | Dónde |
|---|---|
| Web | Servicio `jalp-web`, en `127.0.0.1:3400`. Corre con el usuario `jalp`, no con root |
| Código | `/var/www/jalp/app`, un enlace a la versión activa en `/var/www/jalp/releases/` |
| Claves y configuración | `/var/www/jalp/.env` (solo lo lee root) |
| Base | Base `jalp` en el PostgreSQL del servidor. El usuario `jalp` no tiene contraseña: solo entra desde el mismo servidor |
| Dominio | `/etc/nginx/sites-available/jalp.conf`. Certificado de Let's Encrypt para `jalpsecurity.website` y `www`, se renueva solo |
| Copias | `/var/backups/jalp`, todos los días a las 4:15, se guardan 14 días. Tarea en `/etc/cron.d/jalp-backup` |

El servicio, la copia, nginx y los scripts están en [`deploy/`](deploy/).

## Publicar una versión nueva

Desde la carpeta del proyecto, con los cambios en un commit:

```powershell
git archive --format=tar.gz -o "$env:TEMP\jalp.tar.gz" HEAD
```

```powershell
scp -i "$HOME\.ssh\ginkgo_vps" -P <puerto> "$env:TEMP\jalp.tar.gz" root@<ip>:/var/www/jalp/jalp.tar.gz
```

```powershell
ssh -i "$HOME\.ssh\ginkgo_vps" -p <puerto> root@<ip> "bash /var/www/jalp/app/deploy/publicar.sh"
```

El script compila aparte, cambia a la versión nueva y, si no responde, vuelve sola a la anterior. Si cambió `deploy/jalp-web.service` o `deploy/jalp-backup.cron`, hay que copiarlos a mano a `/etc/systemd/system/` (y correr `systemctl daemon-reload`) o a `/etc/cron.d/jalp-backup`.

## Tareas en el servidor

Cambiar claves o configuración, y aplicarlas:

```bash
nano /var/www/jalp/.env
systemctl restart jalp-web
```

Cambiar la contraseña del panel sin que se vea en pantalla:

```bash
bash /var/www/jalp/app/deploy/cargar-claves.sh
```

Ver el estado y los errores:

```bash
systemctl status jalp-web
journalctl -u jalp-web -n 50
```

Hacer una copia ahora:

```bash
runuser -u jalp -- sh /var/www/jalp/app/deploy/backup.sh
```

Restaurar una copia. **Reemplaza todos los pedidos y clientes actuales**; hacé una copia antes:

```bash
systemctl stop jalp-web
runuser -u jalp -- pg_restore --clean --if-exists --single-transaction -d jalp /var/backups/jalp/jalp-AAAA-MM-DD.dump
systemctl start jalp-web
```

Volver a la versión anterior del código:

```bash
cd /var/www/jalp && ls releases && readlink app
ln -sfn releases/<la-anterior> app && systemctl restart jalp-web
```

## Dominio

Desde el 23/12/2026, `jalpsecurity.website` apunta al VPS. El DNS se maneja en el panel de DonWeb (sus servidores figuran como `hostmar.com`): es el registro **A** del dominio, y `www` lo sigue solo. Los registros MX no se tocan.

Para volver a Vercel, poner `216.198.79.1` en ese registro A.

Si hubiera que rehacer el certificado:

```bash
certbot certonly --webroot -w /var/www/certbot --cert-name jalpsecurity.website -d jalpsecurity.website -d www.jalpsecurity.website
nginx -t && systemctl reload nginx
```

## Desinstalar

**Borra la tienda, los pedidos y los clientes.** Antes, guardá una copia fuera del servidor. No afecta a los otros proyectos.

```bash
systemctl disable --now jalp-web
rm /etc/systemd/system/jalp-web.service /etc/cron.d/jalp-backup
rm /etc/nginx/sites-enabled/jalp.conf /etc/nginx/sites-available/jalp.conf
systemctl daemon-reload
nginx -t && systemctl reload nginx
certbot delete --cert-name jalpsecurity.website
cd /tmp && runuser -u postgres -- dropdb jalp && runuser -u postgres -- dropuser jalp
rm -r /var/www/jalp /var/backups/jalp
deluser --system jalp
```

## Pendiente

- Cargar las claves en `/var/www/jalp/.env` y los datos bancarios reales en `/admin`. Lo que queda vacío no se ofrece en la tienda.
- Guardar las copias también fuera del VPS: hoy quedan en el mismo disco.
