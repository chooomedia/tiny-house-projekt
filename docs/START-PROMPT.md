# Startprompt für Claude Code

## Nächste Session (Phase 5)

```
Lies zuerst CLAUDE.md und docs/PHASE-5.md, dann die komplette Codebase
(src/index.html, src/js/*.js, tests/). Arbeite im Plan-Mode: fasse den Stand in
5 Punkten zusammen und schlage den nächsten Schritt aus docs/PHASE-5.md vor
(offen: Energie-Monatswerte, Bankangebot über n8n, Grundstücks-Finder DE).
Bedingungen: kein doppelter Code, Logik in reine Module mit Tests, Netzwerk in
Tests nur über fetchImpl, ein Commit pro Schritt (Englisch, Conventional
Commits), echte Umlaute, keine erfundenen Zahlen.
Nach meiner Freigabe: umsetzen, npm test, npm run smoke, npm run gate laufen
lassen, Ergebnis berichten.
```

## Phase 4 (abgeschlossen 2026-12-21)

Übernahme des claude.ai-Stands in die Module, siehe docs/PHASE-4.md.

## Phase 3 (abgeschlossen)

```
Lies zuerst CLAUDE.md, docs/RECHERCHE.md und docs/ÜBERGABE.md sowie die komplette
Datei src/index.html. Arbeite im Plan-Mode: fasse den Ist-Stand in 5 Punkten
zusammen und schlage einen Plan für die nächsten Schritte vor (Backlog in
CLAUDE.md, offene Punkte: Segel-Anker statisch bestätigen, Keller-Optionen,
Pfostenraster mit Herstellerdaten). Bedingungen: Verhalten und Parameter bleiben
gleich, kein doppelter Code, Commit-Messages auf Englisch, echte Umlaute im
UI-Text. Nach meiner Freigabe: umsetzen, mit tools/shot.py Screenshots erzeugen
und prüfen (Gate: 8 Presets, Konsolen- und Seitenfehler = rot).
```

Hinweis für günstige Modelle (z.B. DeepSeek, Qwen): Aufgaben klein schneiden (eine Funktion pro Schritt), vor jeder Änderung die betroffene Funktion und ihre Aufrufer zitieren lassen, nach jeder Änderung Screenshot-Test laufen lassen.