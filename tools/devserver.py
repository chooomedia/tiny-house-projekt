"""Gemeinsamer Helfer für die Test-Werkzeuge: Server bei Bedarf selbst starten.

Läuft unter base_url schon unser Server (index.html wird ausgeliefert), wird er genutzt.
Sonst startet ensure_server() tools/serve.mjs auf dem Port der URL, wartet, bis er
antwortet, und beendet ihn am Ende wieder. OFFLINE=1 wird an serve.mjs weitergereicht.
Ein fremder Dienst auf dem Port (z.B. JSON statt HTML) führt zu einer klaren Meldung.
"""
import contextlib
import os
import subprocess
import time
import urllib.error
import urllib.request
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent.parent


def default_base():
    """BASE_URL oder http://127.0.0.1:$PORT (Default 8765), für alle Werkzeuge gleich."""
    return os.environ.get('BASE_URL', f"http://127.0.0.1:{os.environ.get('PORT', '8765')}")


def _probe(base_url):
    """'ours' = unser Server, 'foreign' = anderer Dienst, None = nichts erreichbar."""
    try:
        with urllib.request.urlopen(f'{base_url}/index.html', timeout=2) as r:
            body = r.read(4096).lower()
            return 'ours' if r.status == 200 and b'<html' in body else 'foreign'
    except urllib.error.HTTPError:
        return 'foreign'
    except (urllib.error.URLError, OSError):
        return None


@contextlib.contextmanager
def ensure_server(base_url, offline=False):
    state = _probe(base_url)
    if state == 'ours':
        yield
        return
    u = urlparse(base_url)
    if state == 'foreign':
        raise SystemExit(f'Unter {base_url} antwortet ein anderer Dienst. '
                         f'Anderen Port wählen, z.B. PORT=8766 npm run gate')
    if u.hostname not in ('127.0.0.1', 'localhost'):
        raise SystemExit(f'Kein Server unter {base_url}')
    env = dict(os.environ, PORT=str(u.port or 80))
    cmd = ['node', str(ROOT / 'tools' / 'serve.mjs')] + (['--offline'] if offline else [])
    proc = subprocess.Popen(cmd, env=env,
                            stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True)
    try:
        for _ in range(100):
            if _probe(base_url) == 'ours':
                break
            if proc.poll() is not None:
                raise SystemExit('Server-Start fehlgeschlagen: ' + (proc.stderr.read() or '').strip())
            time.sleep(0.1)
        else:
            raise SystemExit(f'Server unter {base_url} antwortet nicht')
        print(f'Server gestartet: {base_url} (wird am Ende beendet)')
        yield
    finally:
        proc.terminate()
        try:
            proc.wait(5)
        except subprocess.TimeoutExpired:
            proc.kill()
