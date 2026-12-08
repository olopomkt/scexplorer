#!/bin/bash
# Trava de deploy (padrão da casa, copiada do FALK Blog): a Vercel só publica commit com a marca de deploy
# no TÍTULO. Push sem a marca não publica (nem prévia). Saída 1 = publica · saída 0 = ignora.
# Lê só o título (%s), nunca o corpo: citar a marca no corpo não publica.
titulo="$(git log -1 --format=%s)"
if [[ "$titulo" == *"[deploy]"* ]]; then
  echo "Marca de deploy no título — publicando."
  exit 1
fi
echo "Sem marca de deploy no título — build ignorado."
exit 0
