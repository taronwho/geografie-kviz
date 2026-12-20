#!/usr/bin/env bash
# Chromium a písma pro Playwright na počítačích GitHubu.
# 1. Cizí zdroje balíčků (packages.microsoft.com) občas vrací 403 a apt-get update pak shodí celou instalaci, i když je Playwright
#    vůbec nepotřebuje. Proto se před instalací vypnou a každý pokus se zopakuje.
# 2. Písma jako v cloudovém kontejneru, kde se testy ladí: Inter pro system-ui a sans-serif, Noto Color Emoji. Bez nich GitHub
#    sáhne po širším DejaVu Sans a testy „vejde se bez posouvání“ padají o pár pixelů, i když na telefonu je vše v pořádku.
set -u
sudo find /etc/apt/sources.list.d -maxdepth 1 -iname '*microsoft*' -print -delete 2>/dev/null || true

opakuj() {
  local pokus
  for pokus in 1 2 3; do
    if "$@"; then return 0; fi
    echo "::warning::$* selhalo (pokus $pokus ze 3), zkouším znovu"
    sleep $((pokus * 15))
  done
  return 1
}

if ! opakuj sudo apt-get update -qq || ! opakuj sudo apt-get install -y -qq fonts-inter fonts-noto-color-emoji fonts-liberation; then
  echo "::error::Písma Inter a Noto Color Emoji se nepodařilo nainstalovat"
  exit 1
fi
sudo tee /etc/fonts/conf.d/56-prefer-inter.conf > /dev/null <<'XML'
<?xml version="1.0"?>
<!DOCTYPE fontconfig SYSTEM "urn:fontconfig:fonts.dtd">
<fontconfig>
  <alias><family>system-ui</family><prefer><family>Inter</family></prefer></alias>
  <alias><family>ui-sans-serif</family><prefer><family>Inter</family></prefer></alias>
  <alias><family>-apple-system</family><prefer><family>Inter</family></prefer></alias>
  <alias><family>BlinkMacSystemFont</family><prefer><family>Inter</family></prefer></alias>
  <alias><family>Segoe UI</family><prefer><family>Inter</family></prefer></alias>
  <alias><family>Helvetica Neue</family><prefer><family>Inter</family></prefer></alias>
  <alias><family>sans-serif</family><prefer><family>Inter</family></prefer></alias>
</fontconfig>
XML
sudo fc-cache -f > /dev/null
echo "system-ui: $(fc-match system-ui)"
echo "sans-serif: $(fc-match sans-serif)"

if ! opakuj npx playwright install --with-deps chromium; then
  echo "::error::Chromium se nepodařilo nainstalovat ani na třetí pokus"
  exit 1
fi
