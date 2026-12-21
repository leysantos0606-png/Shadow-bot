#!/bin/sh
# Supervisor do Shadow: religa o bot quando ele encerra (reiniciar/atualizar = saída 42).
cd "$(dirname "$0")" || exit 1
# Preserva o stdin real: comando em background sem job control recebe /dev/null
# como stdin, o prompt "Digite seu número:" pegava EOF e o bot saía com código 0 em loop.
exec 3<&0
filho=""
parar() {
  [ -n "$filho" ] && kill "$filho" 2>/dev/null
  exit 0
}
trap parar INT TERM
while true; do
  node index.js <&3 &
  filho=$!
  wait "$filho"
  codigo=$?
  filho=""
  # Saída limpa (0) ou Ctrl+C/kill (130/143) não religa; 42 e crash religam.
  if [ "$codigo" -eq 0 ] || [ "$codigo" -eq 130 ] || [ "$codigo" -eq 143 ]; then exit 0; fi
  echo "Shadow encerrou (código $codigo). Religando em 2s..."
  sleep 2
done
