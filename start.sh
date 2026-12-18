#!/bin/sh
# Supervisor do Shadow: religa o bot quando ele encerra (reiniciar/atualizar = saída 42).
cd "$(dirname "$0")" || exit 1
filho=""
parar() {
  [ -n "$filho" ] && kill "$filho" 2>/dev/null
  exit 0
}
trap parar INT TERM
while true; do
  node index.js &
  filho=$!
  wait "$filho"
  codigo=$?
  filho=""
  # Ctrl+C / kill do supervisor não religa.
  if [ "$codigo" -eq 130 ] || [ "$codigo" -eq 143 ]; then exit 0; fi
  echo "Shadow encerrou (código $codigo). Religando em 2s..."
  sleep 2
done
