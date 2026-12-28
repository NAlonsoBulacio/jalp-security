#!/bin/sh
# Copia diaria de la base, 14 días. shortcut: queda en el mismo disco; copiar fuera del VPS.
set -eu
umask 077
f=/var/backups/jalp/jalp-$(date +%F).dump
pg_dump -Fc -d jalp -f "$f.tmp"
mv "$f.tmp" "$f"
find /var/backups/jalp -name 'jalp-*.dump' -mtime +14 -delete
