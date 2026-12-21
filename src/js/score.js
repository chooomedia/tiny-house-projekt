// Projekt-Score und Bewilligungs-Check (Phase 5): reine Funktionen ohne DOM.
// Gleiche Regeln wie im Referenz-Build src/artifact.html (Planung-Tab). Zielwerte sind Annahmen.

// BFE-Annahme der KEV für gute PV-Anlagen: 950 kWh pro kWp und Jahr
// (BFE-Publikationen 9636 und 11799, pubdb.bfe.admin.ch)
export const PV_YIELD = 950;

// Schweizer Ortszeit (MEZ/MESZ nach EU-Regel: letzter Sonntag im März bzw. Oktober, 01:00 UTC) nach UTC-Date
export function zurichToUtc(dateStr, hours) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const lastSunday = (month) => { const t = new Date(Date.UTC(y, month, 0, 1)); t.setUTCDate(t.getUTCDate() - t.getUTCDay()); return t.getTime(); };
  const local = Date.UTC(y, m - 1, d) + hours * 36e5, probe = local - 2 * 36e5;
  const dst = probe >= lastSunday(3) && probe < lastSunday(10);
  return new Date(local - (dst ? 2 : 1) * 36e5);
}

// Energie: Jahresbilanz ohne Speicher-Simulation
export function energy(kwp, consumptionKwh, yieldKwhPerKwp = PV_YIELD) {
  const prod = kwp * yieldKwhPerKwp;
  return { prod, share: consumptionKwh > 0 ? Math.min(1, prod / consumptionKwh) : 0 };
}

// Bewilligungs-Check gegen Grenzwerte, die der Nutzer aus Zonenplan/Baureglement einträgt.
// zone: 'ja' | 'unklar' | 'nein' | 'wald'; maxH/maxA: Zahl oder null (fehlt)
export function permit({ zone, maxH, maxA }, { height, footprint }) {
  if (zone === 'wald') return { level: 'rot', score: 0, issues: ['wald'], todo: [] };
  const issues = [], todo = [];
  if (zone === 'nein') issues.push('zone');
  if (zone === 'unklar') todo.push('zone');
  if (maxH > 0) { if (height > maxH) issues.push('height'); } else todo.push('maxH');
  if (maxA > 0) { if (footprint > maxA) issues.push('footprint'); } else todo.push('maxA');
  const base = zone === 'ja' ? 100 : zone === 'unklar' ? 55 : 20;
  return {
    level: issues.length ? 'rot' : todo.length ? 'gelb' : 'gruen',
    score: Math.max(0, base - issues.length * 30 - todo.length * 10), issues, todo,
  };
}

// Vier Anzeigen 0-100. Wohnqualität: innen bis 60 m² = 50, aussen bis 40 m² = 30, Treppe = 20 (Annahmen)
export function score({ total, budget, share, inner, outer, comfortableStair, permitScore }) {
  const b = budget > 0 && total > 0 ? Math.min(100, budget / total * 100) : 0;
  const q = Math.min(1, inner / 60) * 50 + Math.min(1, outer / 40) * 30 + (comfortableStair ? 20 : 8);
  const s = { budget: b, autarky: share * 100, quality: q, permit: permitScore };
  return { ...s, total: Math.round((s.budget + s.autarky + s.quality + s.permit) / 4) };
}
