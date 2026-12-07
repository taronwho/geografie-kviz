# Vlastní ilustrace – prompty ke zkopírování

Cíl: aby celá hra vypadala originálně. Ilustrace nahradí obecné ikony u titulů, lig, odznaků, dlaždic a v Google Play. Celkem **263 obrázků** (č. 1–263, některá čísla mají víc variant), pořadí je i doporučené pořadí.

## Jak na to

1. Ke **každému** obrázku přiložte `branding/sova-original.jpg`: u sov jako postavu, u ostatních jako vzor stylu (prompt to generátoru řekne).
2. Zkopírujte celý blok promptu. Je kompletní, včetně stylu, pozadí a poměru stran; na konci je i `--ar` pro generátory, které ho používají (Midjourney). Jinde ho můžete smazat, poměr stran je napsaný i slovy.
3. Z několika variant vyberte tu, kde je předmět celý, uprostřed, na jednolitém tmavém pozadí a bez písmen.
4. U sov: vínová barva smí být jen na taláru a čepici. Barvu obleku (zelená, modrá…) hra vyrábí přebarvením vínové, takže červená stuha nebo drahokam by se přebarvily také. Doplňky (brýle, helma, vlajka…) se na tyto obrázky nenasazují, patří jen k sově v logu a profilu.
5. Pošlete mi obrázky do chatu a napište název souboru (např. `liga-zlato`). Vyříznu pozadí, převedu do WebP, u sov vyrobím barvy obleku a zapojím je do hry.

## Co udělám po dodání

1. Uložím soubory do `branding/ikony/`, vyříznu pozadí (`python3 scripts/topic-icons.py …`) a u sov vyrobím barvy obleku (`python3 scripts/owl-robes.py`).
2. Zapojím je: sovy titulů do Úrovní a titulů, erby lig do výzev a žebříčku, symboly do medailí (zamčené jako zašedlý náhled), dlaždice do Více hráčů, úvodu a Učení, sovu s žárovkou do tipů, banner s nápisem pro Google Play, truhlu do okna Truhla Mudrlanta a pruhu Cíle týdne, štít ochrany série k sérii a do Mého postupu.
3. Nové módy (č. 206–263): vyměním konstanty `ART` v modulech. Sovám vyrobím barvy obleku, bossům ne (nepřebarvují se). Textury převedu do WebP bez vyříznutí pozadí a nahradím jimi CSS přechody, rámeček Dobyvatel zpracuji jako ostatní obrázkové rámečky (`python3 scripts/frame-images.py`).
4. Prověřím snímky na 360–412 px ve světlém i tmavém režimu a doplním test, že všechny obrázky existují.
