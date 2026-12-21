import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sunPosition, sunVector } from '../src/js/sun.js';

// Greppen LU laut geo.admin-Suche: lat 47.0566, lon 8.4305
const LAT = 47.0566, LON = 8.4305;
// Höchststand des Tages durch Abtasten im Minutentakt (physikalische Prüfung statt fremder Referenzwerte)
function noon(y, m, d) {
  let best = { elevation: -99 };
  for (let min = 9 * 60; min < 13 * 60; min++) {
    const p = sunPosition(new Date(Date.UTC(y, m - 1, d, 0, min)), LAT, LON);
    if (p.elevation > best.elevation) best = { ...p, min };
  }
  return best;
}
test('Mittagshöhe Sommersonnenwende = 90 - Breite + Deklination', () => {
  const p = noon(2026, 6, 21);
  assert.ok(Math.abs(p.elevation - (90 - LAT + p.declination)) < 0.1);
  assert.ok(p.declination > 23.3 && p.declination < 23.5);
  assert.ok(Math.abs(p.azimuth - 180) < 1.5);
});
test('Mittagshöhe Wintersonnenwende', () => {
  const p = noon(2026, 12, 21);
  assert.ok(p.declination < -23.3 && p.declination > -23.5);
  assert.ok(Math.abs(p.elevation - (90 - LAT + p.declination)) < 0.1);
});
test('Sonnenhöchststand in Mitteleuropa um 11-12 Uhr UTC', () => {
  const p = noon(2026, 3, 20);
  assert.ok(p.min >= 11 * 60 && p.min <= 12 * 60 + 30);
});
test('Morgens Osten, abends Westen', () => {
  const am = sunPosition(new Date(Date.UTC(2026, 5, 21, 5, 0)), LAT, LON);
  const pm = sunPosition(new Date(Date.UTC(2026, 5, 21, 17, 0)), LAT, LON);
  assert.ok(am.azimuth > 45 && am.azimuth < 135);
  assert.ok(pm.azimuth > 225 && pm.azimuth < 315);
});
test('Sonnenvektor: Süden ist +z, Osten +x, Länge 1', () => {
  const s = sunVector(180, 0), o = sunVector(90, 0), v = sunVector(123, 37);
  assert.ok(Math.abs(s.z - 1) < 1e-9 && Math.abs(o.x - 1) < 1e-9);
  assert.ok(Math.abs(Math.hypot(v.x, v.y, v.z) - 1) < 1e-9);
});
