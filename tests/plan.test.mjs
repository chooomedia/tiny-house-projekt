import { test } from 'node:test';
import assert from 'node:assert/strict';
import { zurichToUtc, energy, permit, score, PV_YIELD } from '../src/js/score.js';
import { toDXF, toPDF, toSVG, zip, crc32, bounds } from '../src/js/planexport.js';

test('zurichToUtc: Sommerzeit +2 h, Winterzeit +1 h, Wechsel am letzten Sonntag', () => {
  assert.equal(zurichToUtc('2027-06-21', 18).toISOString(), '2027-06-21T16:00:00.000Z');
  assert.equal(zurichToUtc('2027-01-15', 12).toISOString(), '2027-01-15T11:00:00.000Z');
  assert.equal(zurichToUtc('2027-03-28', 1).toISOString(), '2027-03-28T00:00:00.000Z'); // vor 02:00 MEZ
  assert.equal(zurichToUtc('2027-03-28', 12).toISOString(), '2027-03-28T10:00:00.000Z');
  assert.equal(zurichToUtc('2027-10-31', 12).toISOString(), '2027-10-31T11:00:00.000Z');
});

test('energy: 1.4 kWp x 950 kWh/kWp gegen 2500 kWh', () => {
  const e = energy(1.36, 2500);
  assert.equal(PV_YIELD, 950);
  assert.equal(Math.round(e.prod), 1292);
  assert.ok(Math.abs(e.share - 1292 / 2500) < 0.001);
  assert.equal(energy(10, 2500).share, 1);
});

test('permit: Ampel und Score', () => {
  const m = { height: 8.3, footprint: 48.75 };
  assert.deepEqual(permit({ zone: 'wald' }, m).level, 'rot');
  assert.equal(permit({ zone: 'unklar', maxH: null, maxA: null }, m).level, 'gelb');
  assert.equal(permit({ zone: 'ja', maxH: 9, maxA: 60 }, m).level, 'gruen');
  assert.equal(permit({ zone: 'ja', maxH: 9, maxA: 60 }, m).score, 100);
  const r = permit({ zone: 'ja', maxH: 8, maxA: 40 }, m);
  assert.deepEqual([r.level, r.issues, r.score], ['rot', ['height', 'footprint'], 40]);
  assert.equal(permit({ zone: 'nein', maxH: 9, maxA: 60 }, m).score, 0);
});

test('score: vier Anzeigen und Mittelwert', () => {
  const s = score({ total: 1005353, budget: 139500, share: 0.52, inner: 182, outer: 56, comfortableStair: true, permitScore: 25 });
  assert.equal(Math.round(s.budget), 14);
  assert.equal(s.quality, 100);
  assert.equal(s.total, Math.round((s.budget + 52 + 100 + 25) / 4));
});

const PRIMS = [
  { t: 'poly', layer: 'EG', pts: [[0, 0], [7, 0], [7, -3], [0, -3]] },
  { t: 'circle', layer: 'Treppe', c: [1.1, -2.25], r: 0.9 },
  { t: 'text', layer: 'EG', p: [0.3, -0.4], s: 'Modul A · Ø 1.80 m²', h: 0.28 },
];

test('bounds umfasst Kreise und Texte', () => {
  assert.deepEqual(bounds(PRIMS).map((v) => +v.toFixed(2)), [0, -3.15, 7, 0]);
});

test('toDXF: Struktur, Linienzahl, ASCII-Text', () => {
  const d = toDXF(PRIMS);
  assert.ok(d.startsWith('0\r\nSECTION\r\n2\r\nENTITIES'));
  assert.ok(d.endsWith('0\r\nENDSEC\r\n0\r\nEOF\r\n'));
  assert.equal((d.match(/\r\nLINE\r\n/g) || []).length, 4);
  assert.equal((d.match(/\r\nCIRCLE\r\n/g) || []).length, 1);
  assert.ok(d.includes('Modul A - D 1.80 m2'));
});

test('toPDF: Kopf, xref-Offsets zeigen auf Objekte', () => {
  const u = toPDF(PRIMS, { title: 'Test Grundriss' });
  const s = String.fromCharCode(...u);
  assert.ok(s.startsWith('%PDF-1.4'));
  const xr = +s.match(/startxref\n(\d+)/)[1];
  assert.ok(s.slice(xr).startsWith('xref'));
  const offs = [...s.slice(xr).matchAll(/(\d{10}) 00000 n/g)].map((m) => +m[1]);
  offs.forEach((o, i) => assert.ok(s.slice(o).startsWith(`${i + 1} 0 obj`), `Objekt ${i + 1}`));
  const len = +s.match(/\/Length (\d+)/)[1], st = s.indexOf('stream\n') + 7;
  assert.equal(s.slice(st + len, st + len + 9), 'endstream');
});

test('toSVG: escaped Text und Kreis', () => {
  const s = toSVG(PRIMS, { title: 'A & B' });
  assert.ok(s.includes('A &amp; B') && s.includes('<circle'));
});

test('crc32 Prüfwert und ZIP-Aufbau', () => {
  assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926);
  const z = zip([['plan.dxf', 'abc']]), v = new DataView(z.buffer);
  assert.equal(v.getUint32(0, true), 0x04034b50);
  assert.equal(v.getUint32(14, true), crc32(new TextEncoder().encode('abc')));
  const end = z.length - 22;
  assert.equal(v.getUint32(end, true), 0x06054b50);
  assert.equal(v.getUint16(end + 10, true), 1);
  assert.equal(v.getUint32(v.getUint32(end + 16, true), true), 0x02014b50);
});
