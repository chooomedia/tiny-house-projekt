import { test } from 'node:test';
import assert from 'node:assert/strict';
import { annuity, flatTotal, schedule, summary } from '../src/js/finance.js';

test('Annuität 150 000 zu 1 % p.a. über 240 Monate', () => {
  assert.equal(Math.round(annuity(150000, 1, 240) * 100) / 100, 689.84);
});
test('Pauschal 1 % insgesamt über 240 Monate', () => {
  assert.equal(flatTotal(150000, 1, 240), 631.25);
});
test('Zins 0 % teilt das Kapital gleichmässig', () => {
  assert.equal(annuity(12000, 0, 12), 1000);
});
test('Tilgungsplan endet bei Restschuld 0 und tilgt das Kapital', () => {
  const rows = schedule(150000, 1, 240);
  assert.equal(rows.length, 240);
  assert.ok(rows.at(-1).rest < 0.01);
  const amort = rows.reduce((t, r) => t + r.amortization, 0);
  assert.ok(Math.abs(amort - 150000) < 0.01);
});
test('Ungültige Eingaben ergeben 0', () => {
  assert.equal(annuity(0, 1, 240), 0);
  assert.equal(annuity(1000, 1, 0), 0);
});
test('Zusammenfassung rechnet Gesamtzins', () => {
  const s = summary(150000, 1, 240, 'flat');
  assert.deepEqual(s, { monthly: 631.25, interest: 1500, total: 151500 });
});
