#!/bin/bash
cd "$(dirname "$0")" || exit 1
tentativas=0; espera=2
while [ "$tentativas" -lt 5 ]; do
  node index.js; codigo=$?; tentativas=$((tentativas+1))
  [ "$tentativas" -ge 5 ] && exit "$codigo"
  echo "Reiniciando em ${espera}s..."; sleep "$espera"; espera=$((espera*2)); [ "$espera" -gt 60 ] && espera=60
done
