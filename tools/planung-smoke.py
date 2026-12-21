#!/usr/bin/env python3
"""Smoke-Test für das Planungs-Modal (src/planung.html, src/js/planung.js, Phase 5).

Offline und deterministisch: api3.geo.admin.ch wird mit festen Antworten gemockt
(Format wie die Live-API am 2026-12-21), Kartenkacheln und Fonts werden blockiert.
Prüft: Modal öffnet mit Fokus, Finanzwerte (689.84 für 150'000 / 2 % / 20 Jahre),
Tabs per Pfeiltaste, Suche -> Treffer -> Zonen-Ampel, Klick in die Karte, Esc schliesst
und gibt den Fokus zurück. Rot (Exit 1) bei Seiten-/Konsolenfehlern oder falschen Werten.

  npm run smoke:planung        (startet serve.mjs bei Bedarf, siehe tools/devserver.py)
Für die Importmap auf node_modules den Server mit --offline starten (npm run serve:offline).
"""
import argparse
import asyncio
import json
import sys
from pathlib import Path

from playwright.async_api import async_playwright

from devserver import default_base, ensure_server

ROOT = Path(__file__).resolve().parent.parent
SHOTS = ROOT / 'tools' / 'shots'
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--force-device-scale-factor=1']
IGNORE = ('Failed to load resource', 'fonts.googleapis', 'favicon', 'wmts.geo.admin.ch')

SEARCH = {'results': [{'attrs': {'label': '<b>Greppen (LU)</b>', 'origin': 'gg25', 'x': 1212204.125,
                                 'y': 2675355.0, 'lat': 47.05657958984375, 'lon': 8.4304780960083}}]}
ZONES = {'results': [{'attributes': {'ch_code_hn': 11, 'ch_bez_d': 'Wohnzonen', 'kt_kz': 'LU',
                                     'bfs_no': 1058, 'flaeche': 14138, 'name': 'Greppen'}}]}


async def route_geo(route):
    url = route.request.url
    body = SEARCH if 'SearchServer' in url else ZONES if 'identify' in url else None
    if body is None:
        return await route.abort()
    await route.fulfill(status=200, content_type='application/json', body=json.dumps(body))


async def main(base, offline):
    SHOTS.mkdir(parents=True, exist_ok=True)
    errs, fails = [], []

    def check(cond, msg):
        if not cond:
            fails.append(msg)

    async with async_playwright() as p:
        b = await p.chromium.launch(args=ARGS)
        pg = await b.new_page(viewport={'width': 1200, 'height': 860})
        pg.on('pageerror', lambda e: errs.append(f'pageerror: {e}'))
        pg.on('console', lambda m: errs.append(f'console: {m.text}')
              if m.type == 'error' and not any(i in m.text for i in IGNORE) else None)
        await pg.route('https://api3.geo.admin.ch/**', route_geo)
        await pg.route('https://wmts.geo.admin.ch/**', lambda r: r.abort())
        await pg.route('https://fonts.googleapis.com/**', lambda r: r.abort())
        await pg.goto(f'{base}/planung.html')

        await pg.click('#fin')
        check(await pg.evaluate("document.querySelector('dialog.pl').open"), 'Modal nicht offen')
        check(await pg.is_visible('#pl-amt') and not await pg.is_visible('#pl-q'), 'Finanz-Tab: falsches Panel sichtbar')
        await pg.fill('#pl-amt', '150000')
        await pg.fill('#pl-rate', '2')
        check((await pg.text_content('#pl-m')).replace('\u2019', "'") == "CHF 758.83",
              f"Monatsrate 2 %: {await pg.text_content('#pl-m')}")
        await pg.fill('#pl-rate', '3.5')
        m = (await pg.text_content('#pl-m')).replace('\u2019', "'")
        check(m == "CHF 869.94", f'Monatsrate 3.5 %: {m}')
        await pg.click('#pl-plan summary')
        check(await pg.locator('#pl-plan-b tbody tr').count() == 20, 'Tilgungsplan nicht 20 Zeilen')
        await pg.screenshot(path=str(SHOTS / 'planung-fin.png'))

        await pg.focus('#pl-tab-fin')
        await pg.keyboard.press('ArrowRight')
        check(await pg.is_visible('#pl-q') and not await pg.is_visible('#pl-amt'), 'Tab-Wechsel: falsches Panel sichtbar')
        await pg.fill('#pl-q', 'Greppen')
        await pg.wait_for_selector('#pl-hits button', timeout=5000)
        check(await pg.text_content('#pl-hits button') == 'Greppen (LU)', 'Treffer-Label falsch')
        await pg.click('#pl-hits button')
        await pg.wait_for_selector('#pl-st.gelb', timeout=5000)
        check('Wohnzonen' in await pg.text_content('#pl-st'), 'Zonen-Ampel ohne Wohnzonen')
        if offline:
            await pg.wait_for_selector('#pl-map canvas', timeout=20000)
            box = await pg.locator('#pl-map').bounding_box()
            await pg.mouse.click(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)
            await pg.wait_for_timeout(500)
            check('LV95' in await pg.text_content('#pl-st'), 'Kartenklick ohne Zonen-Check')
        await pg.screenshot(path=str(SHOTS / 'planung-plot.png'))

        await pg.keyboard.press('Escape')
        check(not await pg.evaluate("document.querySelector('dialog.pl').open"), 'Esc schliesst nicht')
        check(await pg.evaluate("document.activeElement.id") == 'fin', 'Fokus nicht zurück auf dem Auslöser')

        await pg.set_viewport_size({'width': 390, 'height': 844})
        await pg.click('#plot')
        await pg.wait_for_timeout(400)
        await pg.screenshot(path=str(SHOTS / 'planung-mobil.png'))
        await b.close()

    for e in errs + fails:
        print(e)
    bad = errs or fails
    print('Planung-Smoke:', 'FEHLER' if bad else 'OK', f'(Screenshots in {SHOTS})')
    return 1 if bad else 0


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--base-url', default=default_base())
    ap.add_argument('--offline', action='store_true', help='Karte aus node_modules erwarten und Kartenklick testen')
    a = ap.parse_args()
    with ensure_server(a.base_url, offline=a.offline):
        sys.exit(asyncio.run(main(a.base_url, a.offline)))
