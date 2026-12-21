#!/usr/bin/env python3
"""Smoke-Test für src/artifact.html (Referenz-Build aus claude.ai, Phase 4).

Lädt die Seite, wartet auf den ersten Frame (window.__ok), schaltet die Kamera-
ansichten, Tag/Nacht, Spiegel und die Tabs der Seitenleiste durch und speichert
Screenshots nach tools/shots/artifact-*.png. Rot (Exit 1) bei Seiten- oder
Konsolenfehlern. Kein Pixel-Diff: die Datei ist Referenz, kein Regressionsziel.

  cd src && python3 -m http.server 8765
  python3 tools/artifact-smoke.py [--base-url URL]  (Default: http://127.0.0.1:$PORT, PORT=8765)

Offline: three.js lokal installieren und die Importmap umschreiben wie in
CLAUDE.md beschrieben (index.local.html), hier analog für artifact.html.
"""
import argparse
import os
import asyncio
import sys
from pathlib import Path

from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parent.parent
SHOTS = ROOT / 'tools' / 'shots'
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
        '--ignore-gpu-blocklist', '--force-device-scale-factor=1', '--hide-scrollbars']
# Netzwerkfehler externer Fonts sind kein Code-Fehler
IGNORE = ('Failed to load resource', 'fonts.googleapis', 'favicon')
STEPS = [
    ('ecke', "#views [data-v=ecke]"),
    ('zufahrt', "#views [data-v=front]"),
    ('terrasse', "#views [data-v=nah]"),
    ('dach', "#views [data-v=dach]"),
    ('keller', "#views [data-v=keller]"),
    ('plan', "#views [data-v=oben]"),
]


async def main(base):
    SHOTS.mkdir(parents=True, exist_ok=True)
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(args=ARGS)
        pg = await b.new_page(viewport={'width': 1366, 'height': 800})
        pg.on('pageerror', lambda e: errs.append(f'pageerror: {e}'))
        pg.on('console', lambda m: errs.append(f'console: {m.text}')
              if m.type == 'error' and not any(i in m.text for i in IGNORE) else None)
        await pg.goto(f'{base}/artifact.html')
        await pg.wait_for_function('window.__ok === 1', timeout=120000)
        click = "s => document.querySelector(s).click()"
        for name, sel in STEPS:
            await pg.evaluate(click, sel)
            await pg.wait_for_timeout(2500)
            await pg.screenshot(path=str(SHOTS / f'artifact-{name}.png'))
        await pg.evaluate(click, '#lightSeg [data-t=nacht]')
        await pg.wait_for_timeout(5000)
        await pg.evaluate(click, '#views [data-v=nah]')
        await pg.wait_for_timeout(2500)
        await pg.screenshot(path=str(SHOTS / 'artifact-nacht.png'))
        await pg.evaluate(click, '#bMir')
        for t in ('bau', 'cost', 'view'):
            await pg.evaluate(click, f'#t_{t}')
            await pg.wait_for_timeout(400)
        await pg.screenshot(path=str(SHOTS / 'artifact-klar.png'))
        await b.close()
    for e in errs:
        print(e)
    print('Artifact-Smoke:', 'FEHLER' if errs else 'OK', f'({len(STEPS) + 2} Screenshots in {SHOTS})')
    return 1 if errs else 0


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--base-url', default=os.environ.get('BASE_URL', f"http://127.0.0.1:{os.environ.get('PORT', '8765')}"))
    sys.exit(asyncio.run(main(ap.parse_args().base_url)))
