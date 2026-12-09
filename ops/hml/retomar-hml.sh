#!/usr/bin/env bash
# Somente instalacao parcial HML existente. Nao executa o provisionador inicial.
set +x
set -Eeuo pipefail
umask 077
unset BASH_ENV ENV SSLKEYLOGFILE PYTHONPATH PYTHONHOME LD_PRELOAD LD_LIBRARY_PATH
export PATH=/usr/sbin:/usr/bin:/sbin:/bin
case "${1:---check}" in
  -h|--help) printf '%s\n' 'sudo bash retomar-hml.sh --check' 'sudo bash retomar-hml.sh --apply'; exit 0 ;;
  --check|--apply) mode=${1:---check} ;;
  *) exit 2 ;;
esac
(( $# <= 1 )) || exit 2
[[ $EUID -eq 0 ]] || { printf '%s\n' 'Requer sudo no VPS HML Ubuntu 24.04.' >&2; exit 2; }
directory=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)
# Verificar SHA externo antes de extrair; o Python verifica cada membro novamente.
exec python3 -I "$directory/retomar_hml.py" "$mode"
