---
name: e2e-test
description: "End-to-end-Test gegen den Full-Stack (PocketBase + React + Mastra) durchführen. Nutzt playwright-cli für interaktive Browser-Steuerung. Startet Seed + Dev-Stack, führt Testszenario durch und erstellt einen Report."
argument-hint: "[seed:] [pb-port:] [fe-port:] [ma-port:] <Testszenario-Beschreibung>"
allowed-tools: Bash Read Grep Glob Write
---

# E2E-Test durchführen

Führe einen End-to-end-Test gegen die laufende Anwendung (PocketBase + React, optional Mastra) durch. Nutze `playwright-cli` für die Browser-Steuerung und erstelle einen Report.

## 1. Argumente parsen

- Format: `[seed-name:] [pb-port:NNNN] [fe-port:NNNN] [ma-port:NNNN] Beschreibung des Testszenarios`
- Wenn ein Token vor einem Doppelpunkt steht, ist das der Seed-Name:
  - `basic: Prüfe ob die Homepage lädt` → Seed `basic`, Szenario: "Prüfe ob die Homepage lädt"
  - `login-flow: Teste Login und Redirect` → Seed `login-flow`
- `pb-port:NNNN` → PocketBase-Port (default: `8090`)
- `fe-port:NNNN` → Frontend-Port (default: `5173`)
- `ma-port:NNNN` → Mastra-Port (default: `4111`)
  - Beispiel: `basic: pb-port:8091 fe-port:5174 ma-port:4112 Teste alles`
- Ohne Doppelpunkt: gesamter Text ist das Szenario, wähle den passenden Seed (default: `basic`)
- Ohne Argumente: Frage den User nach dem Testszenario

## 2. Seed finden oder erstellen

1. Verfügbare Seeds auflisten: `just pb-seeds`
2. Bestehende Seeds lesen um zu prüfen, welcher die benötigten Daten liefert
3. Wenn ein passender Seed existiert: verwenden
4. Wenn keiner passt: Erstelle einen neuen Seed nach den Konventionen in `pocketbase/seeds/README.md` und dem Pattern aus bestehenden Seeds (z.B. `basic.sh`). Nutze dafür die `create-seed` Skill-Logik:
   - `_helpers.sh` sourcen
   - `setup_superuser` für den Superuser
   - `api_check` für weitere Daten
   - Sprechender Name, Kommentare, Summary

## 3. Dev-Stack starten

```bash
# PocketBase mit Seed starten (resettet DB, wartet auf Health-Check)
PB_PORT=<pb-port> just pb-seed <seed-name>

# Frontend-Dev-Server im Hintergrund starten
PB_PORT=<pb-port> FE_PORT=<fe-port> just fe-dev &

# Warten bis Frontend erreichbar ist
for i in $(seq 1 30); do
  curl -sf http://localhost:<fe-port> > /dev/null 2>&1 && break
  sleep 1
done
```

```bash
# Mastra Dev Server im Hintergrund starten
MA_PORT=<ma-port> just ma-dev &

# Warten bis Mastra erreichbar ist
for i in $(seq 1 30); do
  curl -sf http://localhost:<ma-port> > /dev/null 2>&1 && break
  sleep 1
done
```

Prüfe, dass alle drei Services laufen bevor du weitermachst.

## 4. Testszenario mit playwright-cli durchführen

### Browser-Setup

Vor dem ersten `open` sicherstellen, dass playwright-cli initialisiert ist und den bundled Chromium nutzt (kein System-Chrome vorhanden):

```bash
# Workspace initialisieren (erzeugt .playwright/cli.config.json)
playwright-cli install

# Channel leeren, damit der bundled Chromium statt System-Chrome genutzt wird
sed -i 's/"channel": "chromium"/"channel": ""/' .playwright/cli.config.json
```

### Grundlegender Workflow

Nutze die `playwright-cli` Skill als Kommando-Referenz:

```bash
# Browser öffnen und zur App navigieren
playwright-cli open http://localhost:<fe-port>

# Snapshot machen um den Seiteninhalt und Element-Refs zu sehen
playwright-cli snapshot

# Mit Elementen interagieren (Refs aus dem Snapshot verwenden)
playwright-cli click e15
playwright-cli fill e22 "user@test.local"
playwright-cli click e30

# Nach jeder Aktion erneut Snapshot machen und Ergebnis prüfen
playwright-cli snapshot
```

### Vorgehen

1. **Snapshot lesen**: Nach jedem `snapshot` die Element-Refs und den Seiteninhalt analysieren
2. **Interagieren**: Die zum Szenario passenden Aktionen durchführen (`click`, `fill`, `type`, `select`, `check` etc.)
3. **Prüfen**: Nach jeder Aktion per Snapshot verifizieren, dass das erwartete Ergebnis eingetreten ist (richtige URL, erwartete Elemente sichtbar, Texte korrekt)
4. **Bei Fehlern**: Console-Logs prüfen (`playwright-cli console`), Netzwerk-Requests prüfen (`playwright-cli network`), Ansatz anpassen

### Artefakte erstellen (nach Bedarf)

Entscheide selbst, welche Artefakte für das Szenario sinnvoll sind:

- **Screenshots**: `playwright-cli screenshot --filename=<step-name>.png` — Bei visuellen Tests oder zum Dokumentieren von Zuständen
- **Videos**: `playwright-cli video-start <name>.webm` / `playwright-cli video-stop` — Bei komplexen Flows oder zur Demonstration
- **Traces**: `playwright-cli tracing-start` / `playwright-cli tracing-stop` — Zum Debugging von Timing-Problemen
- **Console/Network**: `playwright-cli console`, `playwright-cli network` — Bei API- oder JavaScript-Fehlern

## 5. Report erstellen

Erstelle einen Markdown-Report unter `e2e-reports/<YYYY-MM-DD>-<slug>.md`:

```markdown
# E2E-Test: <Szenario-Titel>

**Datum**: YYYY-MM-DD
**Seed**: <seed-name>
**Ergebnis**: PASS / FAIL

## Szenario

<Beschreibung was getestet wurde>

## Schritte

1. <Schritt 1> — Ergebnis
2. <Schritt 2> — Ergebnis
...

## Ergebnis

<Zusammenfassung: Was funktioniert, was nicht>

## Artefakte

- [Screenshot: ...](screenshot.png)
- [Video: ...](recording.webm)

## Fehler (falls vorhanden)

<Fehlermeldungen, Console-Logs, etc.>
```

Speichere Artefakte (Screenshots, Videos, Traces) im selben `e2e-reports/`-Verzeichnis.

## 6. Aufräumen

```bash
# Browser schließen
playwright-cli close

# Frontend-Dev-Server stoppen
kill $(lsof -ti :<fe-port>) 2>/dev/null || true

# Mastra stoppen
kill $(lsof -ti :<ma-port>) 2>/dev/null || true

# PocketBase stoppen
kill $(lsof -ti :<pb-port>) 2>/dev/null || true
```
