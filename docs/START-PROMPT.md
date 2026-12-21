# Startprompt für Claude Code

## Phase 4 (aktuell)

```
Lies zuerst CLAUDE.md, docs/PHASE-4.md und docs/ÜBERGABE.md, dann die komplette
Codebase (src/index.html, src/js/*.js) und die Referenz src/artifact.html.
Arbeite im Plan-Mode: bestätige das Inventar aus docs/PHASE-4.md Abschnitt 1 gegen
src/artifact.html, nenne Abweichungen und schlage für Schritt 1 aus Abschnitt 3
die konkreten Änderungen vor (Funktionen, Dateien, betroffene Aufrufer).
Bedingungen: Entscheide aus Abschnitt 2 einhalten, kein doppelter Code, ein Commit
pro Schritt (Englisch, Conventional Commits), echte Umlaute im UI-Text.
Nach meiner Freigabe: Schritt umsetzen, python3 tools/shot.py und
python3 tools/artifact-smoke.py laufen lassen, Ergebnis berichten, dann den
nächsten Schritt planen.
```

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