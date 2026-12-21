// Grundriss-Exporte (Phase 5): aus Primitiven in Plan-Koordinaten (Meter, x rechts, y nach Norden)
// SVG, DXF (R12, nur ENTITIES) und PDF (A4 quer, 1:100), dazu ZIP ohne Kompression.
// Primitive: {t:'poly', layer, pts:[[x,y]...], closed, dash} | {t:'circle', layer, c:[x,y], r, dash}
//            | {t:'text', layer, p:[x,y], s, h}
// Gleiche Ausgabe wie der Planung-Tab in src/artifact.html.

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function bounds(prims) {
  let a = [Infinity, Infinity, -Infinity, -Infinity];
  const add = (x, y) => { a = [Math.min(a[0], x), Math.min(a[1], y), Math.max(a[2], x), Math.max(a[3], y)]; };
  for (const o of prims) {
    if (o.t === 'poly') o.pts.forEach((p) => add(...p));
    else if (o.t === 'circle') { add(o.c[0] - o.r, o.c[1] - o.r); add(o.c[0] + o.r, o.c[1] + o.r); }
    else add(...o.p);
  }
  return a;
}

export function toSVG(prims, { title = '', colors = {} } = {}) {
  const b = bounds(prims), pad = 1.5, mm = 10, w = (b[2] - b[0] + 2 * pad) * mm, h = (b[3] - b[1] + 2 * pad) * mm + 18;
  const X = (x) => ((x - b[0] + pad) * mm).toFixed(2), Y = (y) => ((b[3] - y + pad) * mm + 18).toFixed(2), col = (l) => colors[l] || '#1d2b22';
  const el = prims.map((o) => {
    const st = `fill="none" stroke="${col(o.layer)}" stroke-width="0.35"${o.dash ? ' stroke-dasharray="2 1.2"' : ''}`;
    if (o.t === 'poly') return `<polygon points="${o.pts.map((p) => X(p[0]) + ',' + Y(p[1])).join(' ')}" ${st}/>`;
    if (o.t === 'circle') return `<circle cx="${X(o.c[0])}" cy="${Y(o.c[1])}" r="${(o.r * mm).toFixed(2)}" ${st}/>`;
    return `<text x="${X(o.p[0])}" y="${Y(o.p[1])}" font-size="${(o.h * mm).toFixed(1)}" font-family="Helvetica,Arial,sans-serif" fill="${col(o.layer)}">${esc(o.s)}</text>`;
  }).join('');
  const head = `<g font-family="Helvetica,Arial,sans-serif" font-size="3"><text x="4" y="6">${esc(title)}</text><path d="M4 12 h50" stroke="#000" stroke-width="0.6"/><text x="4" y="16">0</text><text x="50" y="16">5 m</text></g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w.toFixed(1)}mm" height="${h.toFixed(1)}mm" viewBox="0 0 ${w.toFixed(1)} ${h.toFixed(1)}"><rect width="100%" height="100%" fill="#fff"/>${head}${el}</svg>`;
}

const ASCII = { 'ä': 'ae', 'ö': 'oe', 'ü': 'ue', 'Ä': 'Ae', 'Ö': 'Oe', 'Ü': 'Ue', 'Ø': 'D', '²': '2', '·': '-' };
export function toDXF(prims) {
  const o = ['0', 'SECTION', '2', 'ENTITIES'], f = (n) => n.toFixed(4);
  const line = (l, a, b) => o.push('0', 'LINE', '8', l, '10', f(a[0]), '20', f(a[1]), '30', '0', '11', f(b[0]), '21', f(b[1]), '31', '0');
  for (const p of prims) {
    if (p.t === 'poly') for (let i = 0; i < p.pts.length - (p.closed === false ? 1 : 0); i++) line(p.layer, p.pts[i], p.pts[(i + 1) % p.pts.length]);
    else if (p.t === 'circle') o.push('0', 'CIRCLE', '8', p.layer, '10', f(p.c[0]), '20', f(p.c[1]), '30', '0', '40', f(p.r));
    else o.push('0', 'TEXT', '8', p.layer, '10', f(p.p[0]), '20', f(p.p[1]), '30', '0', '40', f(p.h), '1', p.s.replace(/[^\x20-\x7e]/g, (c) => ASCII[c] || '?'));
  }
  o.push('0', 'ENDSEC', '0', 'EOF');
  return o.join('\r\n') + '\r\n';
}

// PDF 1.4, eine Seite A4 quer, Helvetica (WinAnsi), Massstab 1:100
export function toPDF(prims, { title = '', colors = {} } = {}) {
  const b = bounds(prims), k = 72 / 25.4 * 10, W0 = 842, H0 = 595;
  const ox = (W0 - (b[2] - b[0]) * k) / 2, oy = (H0 - 40 - (b[3] - b[1]) * k) / 2 + 10;
  const X = (x) => (ox + (x - b[0]) * k).toFixed(2), Y = (y) => (oy + (y - b[1]) * k).toFixed(2);
  const rgb = (c) => [1, 3, 5].map((i) => (parseInt(c.substr(i, 2), 16) / 255).toFixed(3)).join(' ');
  const enc = (s) => s.replace(/[\\()]/g, '\\$&').replace(/[^\x20-\x7e\xa0-\xff]/g, (c) => (c === '·' ? '\xb7' : '-'));
  let c = '0.7 w\n';
  for (const o of prims) {
    const col = rgb(colors[o.layer] || '#1d2b22');
    c += `${col} RG ${col} rg ${o.dash ? '[4 2.5] 0 d' : '[] 0 d'}\n`;
    if (o.t === 'poly') c += o.pts.map((p, i) => `${X(p[0])} ${Y(p[1])} ${i ? 'l' : 'm'}`).join('\n') + (o.closed === false ? '' : ' h') + ' S\n';
    else if (o.t === 'circle') { for (let i = 0; i <= 72; i++) { const a = i / 72 * Math.PI * 2; c += `${X(o.c[0] + Math.cos(a) * o.r)} ${Y(o.c[1] + Math.sin(a) * o.r)} ${i ? 'l' : 'm'}\n`; } c += 'S\n'; }
    else c += `BT /F1 ${(o.h * k).toFixed(1)} Tf ${X(o.p[0])} ${Y(o.p[1])} Td (${enc(o.s)}) Tj ET\n`;
  }
  c += `[] 0 d 0 0 0 RG 0 0 0 rg BT /F1 11 Tf 40 565 Td (${enc(title)}) Tj ET\n1 w 40 548 m ${(40 + 5 * k).toFixed(2)} 548 l S BT /F1 8 Tf 40 538 Td (0) Tj ET BT /F1 8 Tf ${(36 + 5 * k).toFixed(2)} 538 Td (5 m) Tj ET\n`;
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W0} ${H0}] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>', `<< /Length ${c.length} >>\nstream\n${c}endstream`];
  let pdf = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n'; const off = [];
  objs.forEach((o, i) => { off.push(pdf.length); pdf += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xr = pdf.length;
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + off.map((n) => String(n).padStart(10, '0') + ' 00000 n \n').join('') +
    `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xr}\n%%EOF\n`;
  return Uint8Array.from(pdf, (ch) => ch.charCodeAt(0) & 255);
}

const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
export function crc32(u) { let c = 0xffffffff; for (const b of u) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }

// ZIP (Methode 0, UTF-8-Namen, Datum 1980-01-01). files: [[name, string|Uint8Array], ...] -> Uint8Array
export function zip(files) {
  const te = new TextEncoder(), parts = [], cen = []; let off = 0;
  const hdr = (size, fields) => { const v = new DataView(new ArrayBuffer(size)); for (const [o, val, s] of fields) s === 4 ? v.setUint32(o, val, true) : v.setUint16(o, val, true); return new Uint8Array(v.buffer); };
  for (const [name, data] of files) {
    const n = te.encode(name), d = typeof data === 'string' ? te.encode(data) : data, c = crc32(d);
    parts.push(hdr(30, [[0, 0x04034b50, 4], [4, 20, 2], [6, 0x800, 2], [8, 0, 2], [10, 0, 2], [12, 0x21, 2], [14, c, 4], [18, d.length, 4], [22, d.length, 4], [26, n.length, 2], [28, 0, 2]]), n, d);
    cen.push(hdr(46, [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0x800, 2], [10, 0, 2], [12, 0, 2], [14, 0x21, 2], [16, c, 4], [20, d.length, 4], [24, d.length, 4], [28, n.length, 2], [30, 0, 2], [32, 0, 2], [34, 0, 2], [36, 0, 2], [38, 0, 4], [42, off, 4]]), n);
    off += 30 + n.length + d.length;
  }
  const cs = cen.reduce((a, b) => a + b.length, 0);
  const all = [...parts, ...cen, hdr(22, [[0, 0x06054b50, 4], [8, files.length, 2], [10, files.length, 2], [12, cs, 4], [16, off, 4]])];
  const out = new Uint8Array(all.reduce((a, b) => a + b.length, 0)); let p = 0;
  for (const a of all) { out.set(a, p); p += a.length; }
  return out;
}
