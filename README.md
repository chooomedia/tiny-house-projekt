# Tiny House Schweiz

3D-Konfigurator und Kostenrechner für ein modulares Tiny House (3 Module à 7 × 3 m) in einer Waldlichtung.
Projektkontext, Architektur und Arbeitsweise: [CLAUDE.md](CLAUDE.md). Aktueller Arbeitsstand: [docs/PHASE-4.md](docs/PHASE-4.md).

## Schnellstart
Voraussetzungen: nvm (Node 22 aus `.nvmrc`), Python 3.

```bash
nvm install && nvm use  # Node 22 aus .nvmrc
npm ci
npm run setup:py        # .venv mit Playwright 1.63.0 + Chromium für die Tests
npm run check:stack     # zeigt Playwright- und Node-Version
npm run serve           # http://localhost:8765/index.html
```

Tests: `npm run gate` (Bildvergleich, 9 Ansichten), `npm run smoke` (Oberfläche), `npm run smoke:planung` (Modal) und `npm test` (reine Module).
Nach einem Wechsel von Playwright oder Chromium einmal `npm run gate:baseline` und das Ergebnis committen.
