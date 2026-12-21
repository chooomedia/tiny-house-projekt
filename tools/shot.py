#!/usr/bin/env python3
"""Visuelles Regressions-Gate fuer den 3D-Konfigurator.

Testmodus der Seite: index.html?test=1&view=<preset> rendert genau einen Frame nach
allen Assets und Fonts und setzt window.__ready. Dieses Skript rendert die Presets,
vergleicht sie per Pixel-Diff gegen tools/baselines/ und laesst nur durch, wenn
zusaetzlich keine Konsolen- oder Seitenfehler auftreten.

Toleranz: gemessen mit --self-check (jedes Preset zweimal rendern, Lauf gegen Lauf).
Ergebnis auf dieser Maschine (Chromium 161, SwiftShader, 2026-12-20): jeder Lauf
byte-identisch zum anderen, daher ist das Gate strict - jedes einzelne abweichende
Pixel laesst es rot werden. Auf anderer Hardware oder nach Aenderungen am Rendering
mit --update-baseline neu erzeugen; ein zu lasiger Default ware eine geraten.

Ausnahme HUD-Text: DOM-Text (.hud-Container und CSS2D-.dim-Labels) rendert
cross-process in headless SwiftShader in leicht unterschiedlichen Subpixel-Zustaenden,
obwohl Inhalt und Font identisch sind (False Positives im strict Gate, beobachtet
2026-12-21). Diese Rects sind im Diff gejoint (MASK_JS/DIFF_JS-Maske); die 3D-Flaeche
- der eigentliche Regressionstraeager - bleibt unmaskiert und strict.

Modi:
  (ohne Flag)        Presets rendern, Diff gegen Baseline, Exit 0/1
  --self-check       Noise-Floor messen (zwei Laeufe pro Preset), immer Exit 0
  --update-baseline  Shots nach tools/baselines/ kopieren, kein Diff
  --strict           strict trotz gemessenem Floor erzwingen
  --live             alte Klick-Sequenz (a.png-d.png), ohne Diff
"""
import argparse
import os
import asyncio
import base64
import json
import shutil
import sys
import time
from pathlib import Path

from playwright.async_api import async_playwright

from devserver import default_base, ensure_server

ROOT = Path(__file__).resolve().parent.parent
SHOTS = ROOT / 'tools' / 'shots'
BASELINES = ROOT / 'tools' / 'baselines'
# Presets: (Name fuer Datei/Baseline, View, zusaetzliche QS-Parameter).
# Die Zustands-Presets (nacht, keller, kosten, planung) nutzen den ?s=-Mechanismus
# (ui.js TEST-Zweig): JSON mit state-Feldern, cost:true oeffnet die Sidebar.
PRESETS = [
    ('ecke', 'ecke', ''),
    ('front', 'front', ''),
    ('nah', 'nah', ''),
    ('oben', 'oben', ''),
    ('nacht', 'ecke', '&s=' + json.dumps({'night': True})),
    ('keller', 'keller', '&s=' + json.dumps({'levels': {'cellar': True, 'tech': True, 'pipes': True}})),
    ('dach', 'dach', ''),
    ('kosten', 'ecke', '&s=' + json.dumps({'cost': True})),
    ('planung', 'ecke', '&s=' + json.dumps({'side': True, 'tab': 'plan'})),
]
VIEWPORT = {'width': 1280, 'height': 760}
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
        '--ignore-gpu-blocklist', '--force-device-scale-factor=1', '--hide-scrollbars',
        '--force-color-profile=srgb', '--disable-lcd-text']
READY_TIMEOUT_MS = 120000
# Strict-Default, weil --self-check am 2026-12-20 einen Floor von null gemessen hat.
# Wird der Floor einmal nicht null, hier auf False stellen und LOOSE dokumentieren.
STRICT_DEFAULT = True
LOOSE = {'n2': 0.0002, 'max': 8}

# Flimmer-Gate (A16): pro Preset zwei Frames, der zweite nach FLICKER_DEG Grad
# Orbit um das Kontroll-Ziel (window.__orbit in ui.js). Die Parallaxe erzeugt
# zusammenhängende Kantenlinien; Flimmern (Z-Fighting, Schatten-/Bloom-
# Instabilität) erzeugt isolierte Flecken. iso = Anteil der Pixel mit
# Delta > 8 ohne weiteren Delta->8-Nachbarn in einer 5x5-Nachbarschaft.
# Schwelle bewusst locker und FLICKER_STRICT erst auf True, bis die A16-
# Fixes (Schritt 4/5) die Cluster beseitigt haben; dann hier nachziehen.
FLICKER_DEG = 0.5
FLICKER_ISO = 0.002
FLICKER_STRICT = False

# Diff und Diff-Bild im Chromium: createImageBitmap + OffscreenCanvas + getImageData
DIFF_JS = """
async ([a, b, mask]) => {
  mask = mask || [];
  const load = b64 => new Promise((res, rej) => {
    const bin = atob(b64);
    const u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    createImageBitmap(new Blob([u8], {type: 'image/png'})).then(res, rej);
  });
  const [A, B] = await Promise.all([load(a), load(b)]);
  if (A.width !== B.width || A.height !== B.height) throw new Error('size mismatch');
  const cA = new OffscreenCanvas(A.width, A.height), cB = new OffscreenCanvas(B.width, B.height);
  cA.getContext('2d').drawImage(A, 0, 0);
  cB.getContext('2d').drawImage(B, 0, 0);
  const dA = cA.getContext('2d').getImageData(0, 0, A.width, A.height).data;
  const dB = cB.getContext('2d').getImageData(0, 0, B.width, B.height).data;
  const total = dA.length / 4;
  const W = A.width, H = A.height;
  const dArr = new Float32Array(total);
  let max = 0, sum = 0, n0 = 0, n2 = 0, n8 = 0;
  const out = new ImageData(W, H);
  for (let i = 0, p = 0; i < dA.length; i += 4, p++) {
    const x = p % W, y = (p / W) | 0;
    out.data[i + 3] = 255;
    // HUD-Text ( .hud / .dim ) ausserhalb des Vergleichs: DOM-Text rendert
    // cross-process in headless SwiftShader in leicht unterschiedlichen
    // Subpixel-Zustaenden, obwohl Inhalt und Font identisch sind (False
    // Positives im strict Gate). Die 3D-Flaeche bleibt unmaskiert und ist
    // der eigentliche Regressionstraeager.
    let masked = false;
    for (let mi = 0; mi < mask.length; mi++) {
      const r = mask[mi];
      if (x >= r[0] && x < r[0] + r[2] && y >= r[1] && y < r[1] + r[3]) { masked = true; break; }
    }
    if (masked) { out.data[i] = out.data[i + 1] = out.data[i + 2] = 90; dArr[p] = -1; continue; }
    const d = Math.max(Math.abs(dA[i] - dB[i]), Math.abs(dA[i + 1] - dB[i + 1]),
                       Math.abs(dA[i + 2] - dB[i + 2]));
    dArr[p] = d;
    if (d > max) max = d;
    sum += d;
    if (d > 0) n0++;
    if (d > 2) n2++;
    if (d > 8) n8++;
    if (d > 2) { out.data[i] = 255; out.data[i + 1] = out.data[i + 2] = 0; }        // rot
    else if (d > 0) { out.data[i] = 255; out.data[i + 1] = 255; out.data[i + 2] = 0; } // gelb
    else { out.data[i] = out.data[i + 1] = out.data[i + 2] = 60; }                  // dunkelgrau
  }
  // Flimmer-Heuristik: Delta->8-Pixel ohne weiteren Delta->8-Nachbarn in 5x5
  // sind isolierte Flecken (Flimmer-Kandidat); Parallaxe gibt Linien.
  const hot = new Uint8Array(total);
  for (let p = 0; p < total; p++) if (dArr[p] > 8) hot[p] = 1;
  let iso = 0;
  for (let p = 0; p < total; p++) {
    if (!hot[p]) continue;
    const x = p % W, y = (p / W) | 0;
    let neigh = 0;
    for (let dy = -2; dy <= 2 && !neigh; dy++)
      for (let dx = -2; dx <= 2; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        if (hot[ny * W + nx]) { neigh = 1; break; }
      }
    if (!neigh) iso++;
  }
  const cD = new OffscreenCanvas(A.width, A.height);
  cD.getContext('2d').putImageData(out, 0, 0);
  const blob = await cD.convertToBlob({type: 'image/png'});
  const buf = new Uint8Array(await blob.arrayBuffer());
  let s = '';
  for (let i = 0; i < buf.length; i += 8192) s += String.fromCharCode.apply(null, buf.subarray(i, i + 8192));
  return {
    max, mean: sum / total, n0: n0 / total, n2: n2 / total, n8: n8 / total,
    iso: iso / total,
    diff: 'data:image/png;base64,' + btoa(s),
  };
}
"""


# Bounding-Rects der HUD-Text-Overlays (.hud-Container und CSS2D-.dim-Labels),
# die im Pixel-Diff ausgeblendet werden (siehe DIFF_JS-Maske). getBoundingClientRect
# liefert CSS-Pixel; bei device_scale_factor=1 entspricht das 1:1 den Shot-Pixeln.
MASK_JS = """
() => [...document.querySelectorAll('.hud,.dim')].map(e => {
  const r = e.getBoundingClientRect();
  return [r.left, r.top, r.width, r.height];
})
"""


def b64(path):
    return base64.b64encode(Path(path).read_bytes()).decode()


async def render(browser, base, preset, view=None, qs='', tag='', flicker=True):
    """Ein Preset im Testmodus rendern; Fehler der Seite zurueckgeben.
    Mit flicker=True entsteht zusaetzlich der Orbit-Frame (Flimmer-Gate,
    window.__orbit in ui.js) und renderer.info; tag markiert Nebelaeufe."""
    errs = []
    ctx = await browser.new_context(viewport=VIEWPORT, device_scale_factor=1,
                                    reduced_motion='no-preference')
    pg = await ctx.new_page()
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    t0 = time.time()
    await pg.goto(f'{base}/index.html?test=1&view={view or preset}{qs}')
    await pg.wait_for_function('window.__ready===true', timeout=READY_TIMEOUT_MS)
    dt = time.time() - t0
    path = SHOTS / f'{preset}{tag}.png'
    await pg.screenshot(path=str(path))
    info = await pg.evaluate('window.__info()')
    orb = None
    if flicker and not tag:
        await pg.evaluate(f'window.__orbit({FLICKER_DEG})')
        await pg.evaluate('window.__render()')
        orb = SHOTS / f'{preset}.orb.png'
        await pg.screenshot(path=str(orb))
    mask = await pg.evaluate(MASK_JS)
    await ctx.close()
    return path, errs, dt, orb, info, mask


async def flicker_measure(browser, pa, orb, info, entry, mask=None):
    """Orbit-Frame gegen Hauptframe: Flimmer-Metriken + renderer.info ins
    Report-JSON. iso <= FLICKER_ISO besteht; ab FLICKER_STRICT entscheidet
    das mit (bis die A16-Fixes die Cluster beseitigt haben)."""
    fd = await diff_pair(browser, pa, orb, mask)
    entry['flicker'] = {k: fd[k] for k in ('max', 'mean', 'n0', 'n2', 'n8', 'iso')}
    entry['info'] = info
    ok = fd['iso'] <= FLICKER_ISO
    entry['flickerPass'] = ok
    print(f"  flicker iso={fd['iso']:.6f} n8={fd['n8']:.6f} max={fd['max']} | "
          f"calls={info['calls']} tris={info['triangles']} "
          f"tex={info['textures']} geo={info['geometries']}")
    return ok


async def diff_pair(browser, pa, pb, mask=None):
    pg = await browser.new_page()
    r = await pg.evaluate(DIFF_JS, [b64(pa), b64(pb), mask or []])
    await pg.close()
    return r


def verdict(stats, strict):
    if strict:
        return stats['n0'] == 0
    return stats['n2'] <= LOOSE['n2'] and stats['max'] <= LOOSE['max']


async def run_live(browser, base):
    """Alte Klick-Sequenz, unchanged, fuer manuellen Augenschein."""
    pg = await (await browser.new_context(viewport=VIEWPORT)).new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    await pg.goto(f'{base}/index.html')
    await pg.wait_for_timeout(9000)
    await pg.screenshot(path=str(ROOT / 'a.png'))
    await pg.click('#bMir')
    await pg.wait_for_timeout(3000)
    await pg.screenshot(path=str(ROOT / 'b.png'))
    await pg.click('button[data-v="nah"]')
    await pg.wait_for_timeout(3000)
    await pg.screenshot(path=str(ROOT / 'c.png'))
    await pg.click('#bPar')
    await pg.evaluate("()=>{const e=document.getElementById('p_kr');e.value=3;e.dispatchEvent(new Event('input',{bubbles:true}))}")
    await pg.click('button[data-v="ecke"]')
    await pg.wait_for_timeout(4000)
    await pg.screenshot(path=str(ROOT / 'd.png'))
    print('\n'.join(errs[:20]))
    await pg.context.close()
    return 1 if errs else 0


async def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument('--base-url', default=default_base())
    ap.add_argument('--self-check', action='store_true', help='Noise-Floor messen')
    ap.add_argument('--update-baseline', action='store_true')
    ap.add_argument('--strict', action='store_true')
    ap.add_argument('--live', action='store_true', help='alte Klick-Sequenz')
    a = ap.parse_args()
    with ensure_server(a.base_url):
        return await run(a)


async def run(a):
    SHOTS.mkdir(parents=True, exist_ok=True)
    BASELINES.mkdir(parents=True, exist_ok=True)

    async with async_playwright() as p:
        browser = await p.chromium.launch(args=ARGS)
        if a.live:
            rc = await run_live(browser, a.base_url)
            await browser.close()
            return rc
        report = []
        fail = False
        strict = a.strict or STRICT_DEFAULT
        for preset, view, qs in PRESETS:
            pa, errs, dt, orb, info, mask = await render(browser, a.base_url, preset, view, qs,
                                                         flicker=not a.self_check)
            entry = {'preset': preset, 'seconds': round(dt, 1), 'errors': errs[:10]}
            if errs:
                fail = True
            if orb is not None:
                fok = await flicker_measure(browser, pa, orb, info, entry, mask)
                if FLICKER_STRICT and not fok:
                    fail = True
            if a.self_check:
                pb, errs2, _, _, _, _ = await render(browser, a.base_url, preset, view, qs, '.b',
                                                     flicker=False)
                entry['errors'] += errs2[:10]
                entry['floor'] = await diff_pair(browser, pa, pb, mask)
                fail = fail or bool(errs2)
                report.append(entry)
                print(f"{preset}: floor max={entry['floor']['max']} "
                      f"n0={entry['floor']['n0']:.6f}")
                continue
            if a.update_baseline:
                shutil.copy(pa, BASELINES / f'{preset}.png')
                entry['baseline'] = 'updated'
                report.append(entry)
                print(f'{preset}: baseline aktualisiert ({dt:.1f}s)')
                continue
            bl = BASELINES / f'{preset}.png'
            if not bl.exists():
                fail = True
                entry['error'] = f'Baseline fehlt: {bl} (--update-baseline)'
                report.append(entry)
                print(f'{preset}: FEHLER Baseline fehlt')
                continue
            d = await diff_pair(browser, pa, bl, mask)
            diff_path = SHOTS / f'{preset}.diff.png'
            diff_path.write_bytes(base64.b64decode(d['diff'].split(',', 1)[1]))
            ok = verdict(d, strict)
            fail = fail or not ok
            entry.update({k: d[k] for k in ('max', 'mean', 'n0', 'n2', 'n8')})
            entry['pass'] = ok
            report.append(entry)
            print(f"{preset}: {'OK ' if ok else 'FEHLER'} max={d['max']} "
                  f"mean={d['mean']:.2f} n0={d['n0']:.6f} n2={d['n2']:.6f} "
                  f"({dt:.1f}s)")
        (SHOTS / 'report.json').write_text(json.dumps(report, indent=1))
        await browser.close()
        if a.self_check:
            print('self-check: siehe tools/shots/report.json')
            return 0
        print('Gate:', 'FEHLER' if fail else 'gruen')
        return 1 if fail else 0


if __name__ == '__main__':
    sys.exit(asyncio.run(main()))