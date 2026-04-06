---
name: create-seed
description: "PocketBase Seed-Skript erstellen oder anpassen. Generiert Bash-Skripte mit Testdaten für verschiedene Szenarien (z.B. Login-Tests, Demo-Daten, E2E-Szenarien)."
argument-hint: "<seed-name> <Beschreibung der benötigten Daten>"
allowed-tools: Bash Read Grep Glob Write
---

# PocketBase Seed erstellen

Erstelle ein Seed-Skript, das eine frische PocketBase-Instanz mit den benötigten Testdaten befüllt.

## 1. Argumente parsen

- `$0` = Seed-Name (kebab-case, z.B. `login-flow`, `multi-user`, `demo`)
- Rest von `$ARGUMENTS` = Beschreibung der benötigten Daten
- Ohne Argumente: Frage den User nach Seed-Name und Datenbeschreibung

## 2. Kontext verstehen

Bevor du den Seed schreibst, lies dich ein:

1. **Konventionen lesen**: `pocketbase/seeds/README.md`
2. **Bestehende Seeds auflisten**: `just pb-seeds`
3. **Bestehende Seeds lesen**: Lies alle `.sh`-Dateien in `pocketbase/seeds/` (außer `_helpers.sh`) um Duplikate zu vermeiden und bestehende Patterns zu übernehmen
4. **Helper-Funktionen verstehen**: `pocketbase/seeds/_helpers.sh` — verfügbare Funktionen: `info`, `fail`, `json_val`, `api`, `api_check`, `setup_superuser`
5. **Collections prüfen**: Falls PocketBase-Migrations oder Collection-Definitionen existieren, lies sie um gültige Felder und Relationen zu kennen

## 3. Seed-Skript erstellen

Erstelle die Datei `pocketbase/seeds/<seed-name>.sh` mit folgender Struktur:

```bash
#!/usr/bin/env bash
# <seed-name> — <Kurzbeschreibung: Was erstellt dieser Seed?>
#
# Erstellt:
#   <Auflistung aller Entitäten mit Credentials>
#   Superuser:  admin@test.local / testpass123456
#   User:       user@test.local  / testpass123
source "$(dirname "$0")/_helpers.sh"

# ─── Configuration ────────────────────────────────────────────────────────────
# Alle Credentials und Konstanten als Variablen definieren.

SUPERUSER_EMAIL="admin@test.local"
SUPERUSER_PASS="testpass123456"

# ─── Seed ─────────────────────────────────────────────────────────────────────
# Superuser MUSS immer zuerst erstellt werden (setzt AUTH_TOKEN).

setup_superuser "$SUPERUSER_EMAIL" "$SUPERUSER_PASS"

# Weitere Daten per REST API erstellen.
# Jeden Abschnitt kommentieren: Was wird erstellt und warum.

info "Creating ..."
api_check "label" POST "/api/collections/<collection>/records" "$AUTH_TOKEN" \
  '{ ... }'

# ─── Summary ──────────────────────────────────────────────────────────────────

echo ""
echo "=== Seed complete ==="
echo ""
echo "Erstellt:"
echo "  ..."
```

### Namenskonventionen

- **Sprechende Namen** in kebab-case: `login-with-avatar`, `empty-workspace`, `multi-user-chat`
- Der Name beschreibt das **Szenario**, nicht die Daten: `login-flow` statt `two-users`
- Dateiname = Seed-Name: `demo.sh` → `just pb-seed demo`

### Qualitätsregeln

- **Kommentar-Header**: Name, Kurzbeschreibung und alle erstellten Credentials/Entitäten
- **Configuration-Block**: Alle Werte als Variablen oben, keine Magic Strings im Seed-Block
- **Kommentare**: Jeder logische Abschnitt hat einen Kommentar der erklärt *was* und *warum*
- **Summary**: Am Ende alle erstellten Entitäten mit Credentials ausgeben
- **Idempotenz**: Seeds laufen immer auf einer frischen DB (`just pb-seed` resettet vorher)

## 4. Seed testen

```bash
just pb-seed <seed-name>
```

Prüfe:
- Alle API-Aufrufe erfolgreich (kein `api_check`-Fehler)
- Summary-Output zeigt alle erstellten Entitäten
- PocketBase läuft danach auf `http://127.0.0.1:8090`

Bei Fehlern: Output analysieren, Seed anpassen, erneut testen.
