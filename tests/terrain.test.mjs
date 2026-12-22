import { test } from 'node:test';
import assert from 'node:assert/strict';
import { height, natural, fbm, noise2, nearestRoad, lawn, flatWeight, TERRAIN, LAWN } from '../src/js/terrain.js';
import { PATH, ORIGIN } from '../src/js/consts.js';

test('noise2 ist deterministisch und begrenzt', () => {
  assert.equal(noise2(1.23, 4.56), noise2(1.23, 4.56));
  for (let i = 0; i < 2000; i++) { const v = noise2(i * .137, i * .291); assert.ok(Math.abs(v) <= 1, `${v}`); }
  assert.ok(Math.abs(noise2(3, 7)) < 1e-12, 'Gitterpunkte sind 0');
});

test('Lichtung ist flach, Hügel wachsen nach aussen', () => {
  for (const [x, z] of [[0, 0], [10, -5], [-20, 15], [TERRAIN.flatR - .1, 0]]) assert.equal(height(x, z), 0);
  let mx = 0; for (let a = 0; a < 6.28; a += .05) mx = Math.max(mx, Math.abs(natural(Math.cos(a) * 150, Math.sin(a) * 150)));
  assert.ok(mx > 3, `Amplitude aussen ${mx}`);
  assert.ok(mx < TERRAIN.amp * 1.5, `Amplitude begrenzt ${mx}`);
});

test('Weg-Korridor folgt dem geglätteten Längsprofil', () => {
  const [x, z] = [PATH[6][0] + ORIGIN.x, PATH[6][1] + ORIGIN.z];
  const r = nearestRoad(x, z);
  assert.ok(r.d < .01);
  assert.ok(Math.abs(height(x, z) - r.h) < 1e-9, 'auf der Mittellinie = Profilhöhe');
  // Steigung entlang des Wegs: über 10 m Abstand höchstens 25 % (Annahme Fahrbarkeit)
  const p = [PATH[5], PATH[6]].map(([a, b]) => [a + ORIGIN.x, b + ORIGIN.z]);
  for (let t = 0; t <= 1; t += .1) {
    const x0 = p[0][0] + (p[1][0] - p[0][0]) * t, z0 = p[0][1] + (p[1][1] - p[0][1]) * t;
    const dl = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]), ux = (p[1][0] - p[0][0]) / dl, uz = (p[1][1] - p[0][1]) / dl;
    const s = Math.abs(height(x0 + ux * 10, z0 + uz * 10) - height(x0, z0)) / 10;
    assert.ok(s < .25, `Steigung ${(s * 100).toFixed(1)} %`);
  }
});

test('fbm normiert', () => {
  let mx = 0; for (let i = 0; i < 3000; i++) mx = Math.max(mx, Math.abs(fbm(i * .071, i * .053)));
  assert.ok(mx <= 1);
});

test('Rasen: leicht wellig, eben an Haus, Weg und Lichtungsrand', () => {
  let mx = 0; for (let x = -26; x < 26; x += .9) for (let z = -26; z < 26; z += .9) mx = Math.max(mx, Math.abs(lawn(x, z)));
  assert.ok(mx > .1 && mx < .45, `Amplitude ${mx}`);
  const flats = [{ rect: [-4, -12, 4, 6] }, { c: [10, 10], r: 3 }];
  assert.equal(lawn(0, 0, flats), 0, 'im Rechteck eben');
  assert.equal(lawn(10, 11, flats), 0, 'im Kreis eben');
  assert.equal(lawn(TERRAIN.flatR, 0), 0, 'am Rand stetig');
  const [x, z] = [PATH[2][0] + ORIGIN.x, PATH[2][1] + ORIGIN.z];
  assert.equal(flatWeight(x, z), 0, 'auf dem Weg eben');
  assert.ok(LAWN.fadeR1 === TERRAIN.flatR);
});
