# Startprompt für Claude Code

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