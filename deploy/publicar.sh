#!/usr/bin/env bash
# Publica /var/www/jalp/jalp.tar.gz. Compila en una carpeta nueva y, si la web no responde, vuelve a la versión anterior.
set -euo pipefail
cd /var/www/jalp
new=releases/$(date +%Y%m%d-%H%M%S)
old=$(readlink app || true)
mkdir -p "$new"
tar -xzf jalp.tar.gz -C "$new" --no-same-owner
chown -R jalp:jalp "$new"

# Con límites, para que compilar no deje sin memoria ni procesador a los otros proyectos.
run() {
  systemd-run --quiet --wait --pipe --collect --uid=jalp --gid=jalp --nice=10 \
    -p MemoryMax=2500M -p MemorySwapMax=0 -p CPUQuota=300% -p PrivateTmp=yes \
    -p WorkingDirectory="$PWD/$new" -p EnvironmentFile=/var/www/jalp/.env -E HOME=/tmp "$@"
}
run npm ci --no-audit --no-fund
run npm run build

ln -sfn "$new" app
if ! { systemctl restart jalp-web && curl -fsS --retry 20 --retry-delay 1 --retry-all-errors -o /dev/null http://127.0.0.1:3400/; }; then
  echo "La versión nueva no respondió. Mirá: journalctl -u jalp-web -n 50" >&2
  if [ -n "$old" ]; then ln -sfn "$old" app; systemctl restart jalp-web; echo "Se volvió a $old" >&2; fi
  exit 1
fi
# Se guarda solo la versión anterior, para poder volver.
ls -d releases/* | { grep -vxF -e "$new" -e "${old:-$new}" || true; } | xargs -r rm -rf
echo "Publicado: $new"
