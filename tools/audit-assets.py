#!/usr/bin/env python3
"""Audit fuer src/assets: Lizenzmanifest vollstaendig und konsistent.

Regeln:
 1. Jede Datei unter src/assets hat einen Manifest-Eintrag (assets.json und
    LICENSES.md sowie Dotfiles ausgenommen).
 2. Jeder Eintrag verweist auf eine existierende Datei.
 3. Alle zwolf Felder vorhanden; Strings nach strip() non-empty, ausser
    "modifications" (darf leer sein).
 4. attribution_required und modified sind JSON-Booleans.
 5. id entspricht dem Dateipfad ohne Endung.
 6. retrieved matcht YYYY-MM-DD.
 7. Lizenz ausser CC0/Public Domain verlangt attribution_required = true.
 8. Keine doppelte id oder file.
Zusaetzlich: node tools/licenses.mjs --check, damit LICENSES.md zum Manifest passt.

Exit 0 bei null Verstossen, sonst 1.
"""
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / 'src' / 'assets'
MANIFEST = ASSETS / 'assets.json'
SKIP = {'assets.json', 'LICENSES.md'}
FIELDS = ['id', 'file', 'source', 'source_url', 'author', 'license', 'license_url',
          'attribution_required', 'modified', 'modifications', 'retrieved', 'status']
FREE_LICENSES = ('cc0-1.0', 'cc0', 'cc0 1.0', 'public domain', 'cc0-1.0 universal')

violations = []


def bad(msg):
    violations.append(msg)


def main():
    if not MANIFEST.exists():
        print(f'FEHLER Manifest fehlt: {MANIFEST}')
        return 1
    try:
        manifest = json.loads(MANIFEST.read_text())
    except json.JSONDecodeError as e:
        print(f'FEHLER assets.json ist kein gueltiges JSON: {e}')
        return 1
    entries = manifest.get('assets')
    if not isinstance(entries, list):
        print('FEHLER assets.json hat kein "assets"-Array')
        return 1

    files_on_disk = {
        str(p.relative_to(ASSETS))
        for p in ASSETS.rglob('*')
        if p.is_file() and not p.name.startswith('.') and p.name not in SKIP
    }
    seen_files, seen_ids = set(), set()
    for n, e in enumerate(entries):
        where = f'Eintrag {n}'
        if not isinstance(e, dict):
            bad(f'{where}: kein Objekt')
            continue
        missing = [f for f in FIELDS if f not in e]
        extra = [k for k in e if k not in FIELDS]
        if missing:
            bad(f'{where} ({e.get("file", "?")}): Felder fehlen: {", ".join(missing)}')
        if extra:
            bad(f'{where} ({e.get("file", "?")}): unbekannte Felder: {", ".join(extra)}')
        f = e.get('file')
        if not isinstance(f, str) or not f.strip():
            bad(f'{where}: file fehlt oder leer')
            continue
        f = f.strip()
        if f in seen_files:
            bad(f'{where}: doppelte file {f}')
        seen_files.add(f)
        i = e.get('id')
        if isinstance(i, str) and i in seen_ids:
            bad(f'{where}: doppelte id {i}')
        if isinstance(i, str):
            seen_ids.add(i)
        if isinstance(i, str) and i != re.sub(r'\.[^.]*$', '', f):
            bad(f'{where}: id "{i}" entspricht nicht file ohne Endung "{f}"')
        for k in ('source', 'source_url', 'author', 'license', 'license_url',
                  'retrieved', 'status'):
            v = e.get(k)
            if not isinstance(v, str) or not v.strip():
                bad(f'{where} ({f}): {k} fehlt oder ist leer')
        if not isinstance(e.get('modifications'), str):
            bad(f'{where} ({f}): modifications muss String sein (darf leer sein)')
        for k in ('attribution_required', 'modified'):
            if not isinstance(e.get(k), bool):
                bad(f'{where} ({f}): {k} muss Boolean sein')
        r = e.get('retrieved')
        if isinstance(r, str) and not re.fullmatch(r'\d{4}-\d{2}-\d{2}', r):
            bad(f'{where} ({f}): retrieved "{r}" ist kein YYYY-MM-DD')
        lic = e.get('license')
        if isinstance(lic, str) and lic.strip().lower() not in FREE_LICENSES:
            if e.get('attribution_required') is not True:
                bad(f'{where} ({f}): Lizenz {lic} ohne attribution_required=true')
        if not (ASSETS / f).is_file():
            bad(f'{where}: Datei fehlt auf Platte: {f}')

    for f in sorted(files_on_disk - seen_files):
        bad(f'Datei ohne Manifest-Eintrag: {f}')

    gen = subprocess.run(['node', str(ROOT / 'tools' / 'licenses.mjs'), '--check'],
                         capture_output=True, text=True)
    if gen.returncode != 0:
        bad('LICENSES.md passt nicht zum Manifest: ' + (gen.stderr or gen.stdout).strip())

    n_files = len(files_on_disk)
    print(f'{n_files} Dateien, {len(entries)} Eintraege, {len(violations)} Verstoesse')
    for v in violations:
        print(' -', v)
    return 1 if violations else 0


if __name__ == '__main__':
    sys.exit(main())