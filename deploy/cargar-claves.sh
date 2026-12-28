#!/usr/bin/env bash
# Cambia claves de la configuración sin mostrarlas. Si recibe líneas CLAVE=valor, las reemplaza; en una terminal, pide la contraseña del panel.
set -euo pipefail
umask 077
env=${1:-/var/www/jalp/.env}
if [ -t 0 ]; then
  read -rsp 'Contraseña nueva para /admin (12 caracteres o más): ' a; echo
  read -rsp 'Repetila: ' b; echo
  [ "$a" = "$b" ] || { echo 'No coinciden. No se cambió nada.'; exit 1; }
  [[ $a =~ ^[^[:space:]\"\'\\]{12,}$ ]] || { echo 'Tiene que tener 12 caracteres o más, sin espacios, comillas ni barras invertidas. No se cambió nada.'; exit 1; }
  new="ADMIN_PASSWORD=$a"
else
  new=$(sed 's/^\xef\xbb\xbf//; s/\r$//' | grep -E "^(SMTP_PASS|SMARTOCK_API_KEY|MP_ACCESS_TOKEN|MP_WEBHOOK_SECRET)=[^[:space:]\"'\\]+$") ||
    { echo 'No llegó ninguna clave válida. No se cambió nada.'; exit 1; }
fi
tmp=$(mktemp "$env.XXXXXX")
trap 'rm -f "$tmp"' EXIT
awk 'BEGIN{FS="="} NR==FNR{v[$1]=$0;next} $1 in v{print v[$1];next} {print}' <(printf '%s\n' "$new") "$env" > "$tmp"
mv "$tmp" "$env"
echo "Cargado: $(cut -d= -f1 <<<"$new" | paste -sd' ')"
[ $# -eq 0 ] || exit 0
systemctl restart jalp-web
curl -fsS --retry 20 --retry-delay 1 --retry-all-errors -o /dev/null http://127.0.0.1:3400/ 2>/dev/null && echo 'La tienda se reinició bien.' || { echo 'La tienda no responde. Mirá: journalctl -u jalp-web -n 50'; exit 1; }
