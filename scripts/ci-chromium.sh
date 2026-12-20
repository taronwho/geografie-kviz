#!/usr/bin/env bash
# Chromium pro Playwright na počítačích GitHubu. Cizí zdroje balíčků (packages.microsoft.com) občas vrací 403 a apt-get update
# pak shodí celou instalaci, i když je Playwright vůbec nepotřebuje. Proto se před instalací vypnou a každý pokus se zopakuje.
set -u
sudo find /etc/apt/sources.list.d -maxdepth 1 -iname '*microsoft*' -print -delete 2>/dev/null || true
for pokus in 1 2 3; do
  if npx playwright install --with-deps chromium; then exit 0; fi
  echo "::warning::Instalace Chromia selhala (pokus $pokus ze 3), zkouším znovu"
  sleep $((pokus * 15))
done
echo "::error::Chromium se nepodařilo nainstalovat ani na třetí pokus"
exit 1
