// Sonnenstand (Phase 5) nach den Näherungsformeln der NOAA Solar Calculator Spreadsheets
// (Meeus, "Astronomical Algorithms"). Ohne Netzwerk, ohne atmosphärische Refraktion.
// Genauigkeit: für Schattenstudien ausreichend (Abweichung deutlich unter 1 Grad).

const D = Math.PI / 180;
const norm = (a) => ((a % 360) + 360) % 360;

// date: JS-Date (UTC-Zeitpunkt), lat/lon in Grad (Ost positiv)
// Rückgabe: azimuth in Grad ab Nord im Uhrzeigersinn, elevation in Grad über dem Horizont
export function sunPosition(date, lat, lon) {
  const jd = date.getTime() / 86400000 + 2440587.5, T = (jd - 2451545) / 36525;
  const L0 = norm(280.46646 + T * (36000.76983 + T * 0.0003032));
  const M = 357.52911 + T * (35999.05029 - 0.0001537 * T);
  const e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
  const C = Math.sin(M * D) * (1.914602 - T * (0.004817 + 0.000014 * T))
    + Math.sin(2 * M * D) * (0.019993 - 0.000101 * T) + Math.sin(3 * M * D) * 0.000289;
  const omega = 125.04 - 1934.136 * T;
  const lambda = L0 + C - 0.00569 - 0.00478 * Math.sin(omega * D);
  const eps0 = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60;
  const eps = eps0 + 0.00256 * Math.cos(omega * D);
  const decl = Math.asin(Math.sin(eps * D) * Math.sin(lambda * D));
  const y = Math.tan(eps * D / 2) ** 2;
  const eot = 4 / D * (y * Math.sin(2 * L0 * D) - 2 * e * Math.sin(M * D)
    + 4 * e * y * Math.sin(M * D) * Math.cos(2 * L0 * D)
    - 0.5 * y * y * Math.sin(4 * L0 * D) - 1.25 * e * e * Math.sin(2 * M * D));
  const utcMin = date.getUTCHours() * 60 + date.getUTCMinutes() + date.getUTCSeconds() / 60;
  const ha = ((utcMin + eot + 4 * lon) / 4 - 180) * D;
  const phi = lat * D;
  const cosZ = Math.sin(phi) * Math.sin(decl) + Math.cos(phi) * Math.cos(decl) * Math.cos(ha);
  const elevation = 90 - Math.acos(Math.min(1, Math.max(-1, cosZ))) / D;
  const azimuth = norm(Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(phi) - Math.tan(decl) * Math.cos(phi)) / D + 180);
  return { azimuth, elevation, declination: decl / D };
}

// Richtung zur Sonne als Einheitsvektor in Szenen-Koordinaten (y oben).
// northDeg: Winkel, um den die Nordrichtung der Szene von -z im Uhrzeigersinn gedreht ist (Annahme 0).
export function sunVector(azimuth, elevation, northDeg = 0) {
  const a = (azimuth - northDeg) * D, el = elevation * D;
  return { x: Math.sin(a) * Math.cos(el), y: Math.sin(el), z: -Math.cos(a) * Math.cos(el) };
}
