import { test } from 'node:test';
import assert from 'node:assert/strict';
import { search, zonesAt, zoneStatus, wgs84ToLv95 } from '../src/js/geoadmin.js';

// Antworten nachgebildet nach realen Abfragen vom 2026-12-21 (Greppen LU)
const ok = (body, seen) => async (url) => { seen?.push(String(url)); return { ok: true, json: async () => body }; };

test('Suche mappt x/y richtig auf Nord/Ost und entfernt HTML', async () => {
  const seen = [];
  const r = await search('Greppen', { fetchImpl: ok({ results: [{ attrs: {
    label: 'Ort <b>Greppen</b> (LU) - Greppen', origin: 'gazetteer', x: 1212204.125, y: 2675355.0, lat: 47.0566, lon: 8.4305 } }] }, seen) });
  assert.deepEqual(r[0], { label: 'Ort Greppen (LU) - Greppen', origin: 'gazetteer', e: 2675355, n: 1212204.125, lat: 47.0566, lon: 8.4305 });
  const u = new URL(seen[0]);
  assert.equal(u.pathname, '/rest/services/api/SearchServer');
  assert.equal(u.searchParams.get('sr'), '2056');
});
test('Suche unter 2 Zeichen fragt nicht an', async () => {
  let called = false;
  assert.deepEqual(await search('G', { fetchImpl: async () => { called = true; } }), []);
  assert.equal(called, false);
});
test('Zonenabfrage liefert Zonen und baut gültige Identify-Parameter', async () => {
  const seen = [];
  const z = await zonesAt(2675355, 1212204, { fetchImpl: ok({ results: [{ attributes: {
    name: 'Greppen', ch_code_hn: '11', kt_kz: 'LU', bfs_no: '1056', flaeche: 14138.0, ch_bez_d: 'Wohnzonen' } }] }, seen) });
  assert.deepEqual(z[0], { code: '11', zone: 'Wohnzonen', gemeinde: 'Greppen', kanton: 'LU', bfs: '1056', flaeche: 14138 });
  const p = new URL(seen[0]).searchParams;
  assert.equal(p.get('layers'), 'all:ch.are.bauzonen');
  assert.equal(p.get('geometry'), '2675355,1212204');
  assert.equal(p.get('mapExtent'), '2675255,1212104,2675455,1212304');
});
test('Ampel: ausserhalb Bauzone rot, innerhalb gelb mit Hinweis auf Zonenplan', () => {
  assert.equal(zoneStatus([]).level, 'rot');
  const s = zoneStatus([{ zone: 'Wohnzonen' }, { zone: 'Wohnzonen' }]);
  assert.equal(s.level, 'gelb');
  assert.match(s.text, /Wohnzonen\. Nutzung/);
});
test('HTTP-Fehler wird geworfen', async () => {
  await assert.rejects(zonesAt(1, 2, { fetchImpl: async () => ({ ok: false, status: 503 }) }), /GeoAdmin 503/);
});

test('wgs84ToLv95 trifft den SearchServer-Punkt Greppen auf unter 1 m', () => {
  const { e, n } = wgs84ToLv95(47.05657958984375, 8.4304780960083);
  assert.ok(Math.abs(e - 2675355.0) < 1, `e ${e}`);
  assert.ok(Math.abs(n - 1212204.125) < 1, `n ${n}`);
});
