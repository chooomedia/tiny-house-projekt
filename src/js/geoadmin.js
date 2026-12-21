// Grundstücks-Finder (Phase 5): Client für die offene GeoAdmin-API des Bundes (api3.geo.admin.ch).
// Quellen: https://api.geo.admin.ch/services/sdiservices.html (SearchServer, Identify),
// Datensatz "Bauzonen Schweiz (harmonisiert)" ch.are.bauzonen (opendata.swiss, Nutzung mit Quellenangabe).
// Geprüft am 2026-12-21: Suchtreffer liefern attrs.x = Nord (LV95), attrs.y = Ost (LV95), dazu lat/lon;
// Identify auf ch.are.bauzonen liefert attributes.ch_code_hn, ch_bez_d, kt_kz, bfs_no, flaeche, name.
// fetchImpl ist injizierbar (Tests, Proxy).

export const API = 'https://api3.geo.admin.ch/rest/services/api';
export const ATTRIBUTION = 'Daten: geo.admin.ch, Bauzonen Schweiz (harmonisiert), ARE';

const text = (s) => String(s ?? '').replace(/<[^>]*>/g, '').trim();

async function getJson(url, fetchImpl, signal) {
  const r = await fetchImpl(url, { signal });
  if (!r.ok) throw new Error(`GeoAdmin ${r.status}`);
  return r.json();
}

// WGS84 (Grad) nach LV95 (Meter), Näherungsformeln von swisstopo, Genauigkeit rund 1 m.
// Quelle: swisstopo, "Näherungsformeln für die Transformation zwischen Schweizer Projektionskoordinaten
// und WGS84". Geprüft am 2026-12-21 gegen SearchServer (Greppen): Abweichung unter 0.2 m.
export function wgs84ToLv95(lat, lon) {
  const p = (lat * 3600 - 169028.66) / 1e4, l = (lon * 3600 - 26782.5) / 1e4;
  return {
    e: 2600072.37 + 211455.93 * l - 10938.51 * l * p - 0.36 * l * p * p - 44.54 * l ** 3,
    n: 1200147.07 + 308807.95 * p + 3745.25 * l * l + 76.63 * p * p - 194.56 * l * l * p + 119.79 * p ** 3,
  };
}

// Orte, Adressen und Parzellen suchen. origins z.B. 'gg25,zipcode,address,parcel,gazetteer'
export async function search(query, { origins = 'gg25,zipcode,address,parcel,gazetteer', limit = 8, fetchImpl = fetch, signal } = {}) {
  const q = query.trim();
  if (q.length < 2) return [];
  const u = new URL(`${API}/SearchServer`);
  u.search = new URLSearchParams({ searchText: q, type: 'locations', origins, sr: '2056', limit: String(limit) });
  const data = await getJson(u, fetchImpl, signal);
  return (data.results || []).map(({ attrs: a = {} }) => ({
    label: text(a.label), origin: a.origin, e: a.y, n: a.x, lat: a.lat, lon: a.lon,
  })).filter((r) => Number.isFinite(r.e) && Number.isFinite(r.n));
}

// Bauzonen an einem Punkt (LV95, Meter). tolerance in Metern, intern auf Pixel umgerechnet.
export async function zonesAt(e, n, { tolerance = 1, fetchImpl = fetch, signal } = {}) {
  const half = 100, px = 500; // 200 m Ausschnitt auf 500 px: 1 px = 0.4 m
  const u = new URL(`${API}/MapServer/identify`);
  u.search = new URLSearchParams({
    geometryType: 'esriGeometryPoint', geometry: `${e},${n}`, layers: 'all:ch.are.bauzonen',
    tolerance: String(Math.max(1, Math.round(tolerance / (2 * half / px)))),
    mapExtent: `${e - half},${n - half},${e + half},${n + half}`, imageDisplay: `${px},${px},96`,
    sr: '2056', returnGeometry: 'false', lang: 'de',
  });
  const data = await getJson(u, fetchImpl, signal);
  return (data.results || []).map(({ attributes: a = {} }) => ({
    code: a.ch_code_hn, zone: text(a.ch_bez_d), gemeinde: text(a.name), kanton: a.kt_kz,
    bfs: a.bfs_no, flaeche: a.flaeche,
  }));
}

// Einordnung für die Ampel im UI. Keine Rechtsauskunft: massgebend ist der kommunale Zonenplan.
export function zoneStatus(zones) {
  if (!zones.length) return { level: 'rot', text: 'Keine Bauzone an diesem Punkt (Bauen in der Regel nicht zulässig)' };
  const names = [...new Set(zones.map((z) => z.zone))].join(', ');
  return { level: 'gelb', text: `Bauzone: ${names}. Nutzung und Masse im kommunalen Zonenplan prüfen.` };
}
