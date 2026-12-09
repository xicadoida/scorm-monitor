#!/usr/bin/env bash
# Executar apenas pelo operador no VPS HML; nao instala nem altera unidades.
set +x
set -Eeuo pipefail
umask 077
unset BASH_ENV ENV PYTHONPATH PYTHONHOME SSLKEYLOGFILE LD_PRELOAD LD_LIBRARY_PATH
export PATH=/usr/sbin:/usr/bin:/sbin:/bin
if [[ ${1:-} == --help || ${1:-} == -h ]]; then
  printf '%s\n' 'sudo bash ops/hml/aceite-hml.sh --check' \
    'sudo bash ops/hml/aceite-hml.sh --run [--with-recovery]' \
    'sudo bash ops/hml/aceite-hml.sh --finish --run-dir DIRETORIO --browser-result RESULTADO'
  exit 0
fi
[[ $EUID -eq 0 ]] || { printf '%s\n' 'Somente root no VPS HML.' >&2; exit 2; }
directory=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)
exec /srv/iaclube-hml/venv/bin/python -I "$directory/aceite_hml.py" "$@"
