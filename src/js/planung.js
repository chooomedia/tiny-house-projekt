// Planungs-Modal (Phase 5, Schritte 1-3): <dialog> mit weichgezeichnetem Hintergrund,
// Tabs "Finanzierung" (finance.js) und "Grundstück" (geoadmin.js + MapLibre, lazy).
// Eigenständig: bringt eigene, mit .pl- präfixierte Styles mit; Einbindung in index.html
// = Importmap-Eintrag "maplibre-gl" + openPlanning({ amount, trigger }).
// Keine API-Schlüssel, keine Personendaten. Externe Dienste: api3.geo.admin.ch, wmts.geo.admin.ch.

import { summary, schedule } from './finance.js';
import { search, zonesAt, zoneStatus, wgs84ToLv95, ATTRIBUTION } from './geoadmin.js';

const chf = (n) => 'CHF ' + Math.round(n).toLocaleString('de-CH');
const chf2 = (n) => 'CHF ' + n.toLocaleString('de-CH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// WMTS EPSG:3857 nach https://api.geo.admin.ch/services/sdiservices.html (geprüft 2026-12-21).
// maxzoom 16 konservativ (höhere Stufen nicht geprüft), darüber skaliert MapLibre hoch.
const WMTS = 'https://wmts.geo.admin.ch/1.0.0';
const MAP_STYLE = {
  version: 8,
  sources: {
    karte: { type: 'raster', tileSize: 256, maxzoom: 16, attribution: '© swisstopo',
      tiles: [`${WMTS}/ch.swisstopo.pixelkarte-farbe/default/current/3857/{z}/{x}/{y}.jpeg`] },
    zonen: { type: 'raster', tileSize: 256, maxzoom: 16, attribution: ATTRIBUTION,
      tiles: [`${WMTS}/ch.are.bauzonen/default/current/3857/{z}/{x}/{y}.png`] },
  },
  layers: [
    { id: 'karte', type: 'raster', source: 'karte' },
    { id: 'zonen', type: 'raster', source: 'zonen', paint: { 'raster-opacity': 0.6 } },
  ],
};

const CSS = `
.pl{border:1px solid rgba(255,255,255,.14);border-radius:16px;padding:0;width:min(720px,calc(100% - 24px));max-height:calc(100dvh - 24px);background:rgba(14,20,16,.92);color:#eef3ef;font:15px/1.45 Archivo,system-ui,sans-serif;box-shadow:0 24px 80px rgba(0,0,0,.5)}
.pl::backdrop{background:rgba(4,8,6,.45);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
@supports not (backdrop-filter:blur(1px)){.pl::backdrop{background:rgba(4,8,6,.75)}}
.pl[open]{display:flex;flex-direction:column;overflow:hidden;height:min(780px,calc(100dvh - 24px))}
.pl .maplibregl-ctrl-group button{width:44px;height:44px}
.pl header{display:flex;align-items:center;gap:8px;padding:10px 10px 0 16px}
.pl h2{font-size:17px;margin:0;flex:1}
.pl button,.pl input,.pl select{font:inherit;color:inherit}
.pl button:not([class*=maplibregl]){min-height:44px;min-width:44px;border:0;border-radius:10px;background:rgba(255,255,255,.08);cursor:pointer;padding:0 14px}
.pl button:not([class*=maplibregl]):hover{background:rgba(255,255,255,.14)}
.pl :focus-visible{outline:3px solid var(--acc,#2bd17e);outline-offset:2px}
.pl [role=tablist]{display:flex;gap:4px;padding:10px 16px 0}
.pl [role=tab][aria-selected=true]{background:var(--acc,#2bd17e);color:#06210f;font-weight:700}
.pl section{padding:14px 16px 16px;overflow:auto;display:grid;gap:12px;flex:1;min-height:0;align-content:start}
.pl section[hidden],.pl details[hidden]{display:none}
.pl label{display:grid;gap:4px;font-size:13px;color:#b9c6bd}
.pl input[type=number],.pl input[type=search]{min-height:44px;border-radius:10px;border:1px solid rgba(255,255,255,.18);background:rgba(0,0,0,.25);padding:0 12px;font-size:16px;font-variant-numeric:tabular-nums}
.pl input[type=range]{accent-color:var(--acc,#2bd17e);height:44px}
.pl .row{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.pl .seg{display:flex;gap:4px}.pl .seg button{flex:1}
.pl .seg button[aria-pressed=true]{background:var(--acc,#2bd17e);color:#06210f;font-weight:700}
.pl .hint{font-size:12px;color:#8fa096}
.pl .ann{color:#f3b54a}
.pl .res{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.pl .res div{background:rgba(255,255,255,.05);border-radius:10px;padding:10px}
.pl .res b{display:block;font-size:18px;color:var(--acc,#2bd17e);font-variant-numeric:tabular-nums}
.pl table{width:100%;border-collapse:collapse;font-size:13px;font-variant-numeric:tabular-nums}
.pl td,.pl th{padding:4px 6px;text-align:right;border-bottom:1px solid rgba(255,255,255,.08)}
.pl td:first-child,.pl th:first-child{text-align:left}
.pl summary{min-height:44px;display:flex;align-items:center;cursor:pointer}
.pl .hits{list-style:none;margin:0;padding:0;display:grid;gap:4px}
.pl .hits button{width:100%;text-align:left}
.pl .map{height:clamp(300px,46dvh,440px);border-radius:12px;overflow:hidden;background:rgba(255,255,255,.04);display:grid;place-items:center;color:#8fa096;font-size:13px}
.pl .map{position:relative}
.pl .attr{position:absolute;right:0;bottom:0;z-index:2;max-width:100%;padding:3px 8px;font-size:11px;line-height:1.3;color:#eef3ef;background:rgba(0,0,0,.65);border-top-left-radius:8px}
.pl .status{border-radius:10px;padding:10px 12px;border-left:4px solid #8fa096;background:rgba(255,255,255,.05)}
.pl .status.rot{border-color:#e5534b}.pl .status.gelb{border-color:#f3b54a}
.pl .ck{display:flex;align-items:center;gap:8px;min-height:44px;font-size:14px;color:inherit}
.pl .ck input{width:20px;height:20px;accent-color:var(--acc,#2bd17e)}
@media (max-width:600px){.pl,.pl[open]{width:100%;max-width:100%;height:100dvh;max-height:100dvh;margin:0;border-radius:0}.pl .res{grid-template-columns:1fr}.pl .map{height:44dvh}}
@media (prefers-reduced-motion:no-preference){.pl[open]{animation:pl-in .18s ease-out}}
@keyframes pl-in{from{opacity:0;transform:translateY(8px)}}
`;

let dlg, trigger, mapState = null;

function html() {
  return `
<header><h2 id="pl-t">Planung</h2><button type="button" data-close aria-label="Schliessen">✕</button></header>
<div role="tablist" aria-label="Planung">
  <button type="button" role="tab" id="pl-tab-fin" aria-controls="pl-fin" aria-selected="true">Finanzierung</button>
  <button type="button" role="tab" id="pl-tab-plot" aria-controls="pl-plot" aria-selected="false" tabindex="-1">Grundstück</button>
</div>
<section id="pl-fin" role="tabpanel" aria-labelledby="pl-tab-fin">
  <label>Betrag in CHF<input type="number" id="pl-amt" min="0" step="1000" inputmode="numeric"><span class="hint" id="pl-amt-h"></span></label>
  <div class="seg" role="group" aria-label="Kreditart">
    <button type="button" data-mode="annuity" aria-pressed="true">Annuität</button>
    <button type="button" data-mode="flat" aria-pressed="false">Pauschalzins</button>
  </div>
  <div class="row">
    <label><span id="pl-rate-l">Zins p.a. in %</span><input type="number" id="pl-rate" min="0" max="20" step="0.05" value="2"><span class="hint ann">Annahme: Satz der Bank eintragen</span></label>
    <label>Laufzeit <output id="pl-yrs-o">20 Jahre</output><input type="range" id="pl-yrs" min="1" max="40" value="20"></label>
  </div>
  <div class="res" aria-live="polite">
    <div>Monatsrate<b id="pl-m">-</b></div><div>Zinskosten<b id="pl-i">-</b></div><div>Rückzahlung<b id="pl-s">-</b></div>
  </div>
  <details id="pl-plan"><summary>Tilgungsplan nach Jahren</summary><div id="pl-plan-b"></div></details>
  <p class="hint">Unverbindliche Rechnung, keine Finanzberatung. Bankangebot per Schnittstelle folgt, sobald ein Testzugang besteht.</p>
</section>
<section id="pl-plot" role="tabpanel" aria-labelledby="pl-tab-plot" hidden>
  <label>Ort, PLZ, Adresse oder Parzelle<input type="search" id="pl-q" autocomplete="off" placeholder="z.B. Greppen" aria-controls="pl-hits"></label>
  <ul class="hits" id="pl-hits" aria-label="Suchtreffer"></ul>
  <div class="map" id="pl-map">Karte lädt …</div>
  <label class="ck"><input type="checkbox" id="pl-zon" checked> Bauzonen anzeigen</label>
  <div class="status" id="pl-st" aria-live="polite">Ort suchen oder in die Karte tippen.</div>
  <p class="hint">Keine Rechtsauskunft: massgebend ist der Zonenplan der Gemeinde.</p>
</section>`;
}

function $(id) { return dlg.querySelector('#' + id); }

function build() {
  if (!document.getElementById('pl-css')) {
    const st = document.createElement('style'); st.id = 'pl-css'; st.textContent = CSS; document.head.append(st);
  }
  dlg = document.createElement('dialog');
  dlg.className = 'pl'; dlg.setAttribute('aria-labelledby', 'pl-t'); dlg.innerHTML = html();
  document.body.append(dlg);

  dlg.querySelector('[data-close]').onclick = () => dlg.close();
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); }); // Klick auf den Hintergrund
  dlg.addEventListener('close', () => trigger?.focus?.());

  const tabs = [...dlg.querySelectorAll('[role=tab]')];
  tabs.forEach((t, i) => {
    t.onclick = () => selectTab(t.id === 'pl-tab-plot' ? 'plot' : 'fin');
    t.onkeydown = (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      const n = tabs[(i + d + tabs.length) % tabs.length]; n.click(); n.focus(); e.preventDefault();
    };
  });

  initFinance();
  initPlot();
}

function selectTab(tab) {
  for (const [k, id] of [['fin', 'pl-fin'], ['plot', 'pl-plot']]) {
    const t = $('pl-tab-' + k), on = k === tab;
    t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; $(id).hidden = !on;
  }
  if (tab === 'plot') ensureMap();
}

// ---------- Finanzierung ----------
let mode = 'annuity';
function initFinance() {
  const upd = () => renderFinance();
  for (const id of ['pl-amt', 'pl-rate', 'pl-yrs']) $(id).addEventListener('input', upd);
  dlg.querySelectorAll('[data-mode]').forEach((b) => {
    b.onclick = () => {
      mode = b.dataset.mode;
      dlg.querySelectorAll('[data-mode]').forEach((x) => x.setAttribute('aria-pressed', x === b));
      $('pl-rate-l').textContent = mode === 'flat' ? 'Gesamtzins über die Laufzeit in %' : 'Zins p.a. in %';
      $('pl-plan').hidden = mode === 'flat';
      upd();
    };
  });
}

function renderFinance() {
  const amt = +$('pl-amt').value || 0, rate = +$('pl-rate').value || 0, yrs = +$('pl-yrs').value, months = yrs * 12;
  $('pl-yrs-o').textContent = `${yrs} ${yrs === 1 ? 'Jahr' : 'Jahre'}`;
  const s = summary(amt, rate, months, mode);
  $('pl-m').textContent = amt ? chf2(s.monthly) : '-';
  $('pl-i').textContent = amt ? chf(s.interest) : '-';
  $('pl-s').textContent = amt ? chf(s.total) : '-';
  if (mode !== 'annuity' || !amt) { $('pl-plan-b').innerHTML = ''; return; }
  const rows = schedule(amt, rate, months), yr = [];
  for (let y = 0; y < yrs; y++) {
    const part = rows.slice(y * 12, y * 12 + 12);
    yr.push(`<tr><td>${y + 1}</td><td>${chf(part.reduce((a, r) => a + r.interest, 0))}</td><td>${chf(part.reduce((a, r) => a + r.amortization, 0))}</td><td>${chf(part.at(-1).rest)}</td></tr>`);
  }
  $('pl-plan-b').innerHTML = `<table><thead><tr><th>Jahr</th><th>Zins</th><th>Tilgung</th><th>Restschuld</th></tr></thead><tbody>${yr.join('')}</tbody></table>`;
}

// ---------- Grundstück ----------
let searchCtl, zoneCtl, timer;
function initPlot() {
  $('pl-q').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(runSearch, 250); });
  $('pl-zon').addEventListener('change', (e) => mapState?.map.setLayoutProperty('zonen', 'visibility', e.target.checked ? 'visible' : 'none'));
}

async function runSearch() {
  const q = $('pl-q').value, list = $('pl-hits');
  searchCtl?.abort(); searchCtl = new AbortController();
  if (q.trim().length < 2) { list.innerHTML = ''; return; }
  try {
    const hits = await search(q, { signal: searchCtl.signal });
    list.innerHTML = hits.length ? '' : '<li class="hint">Keine Treffer</li>';
    for (const h of hits) {
      const li = document.createElement('li'), b = document.createElement('button');
      b.type = 'button'; b.textContent = h.label; b.onclick = () => pick(h);
      li.append(b); list.append(li);
    }
  } catch (e) { if (e.name !== 'AbortError') list.innerHTML = '<li class="hint">Suche nicht erreichbar</li>'; }
}

function pick(h) {
  $('pl-hits').innerHTML = ''; $('pl-q').value = h.label;
  showPoint(h.lat, h.lon, h.e, h.n, 15);
}

function showPoint(lat, lon, e, n, zoom) {
  if (mapState) {
    const { map, maplibre } = mapState;
    if (!mapState.marker) mapState.marker = new maplibre.Marker({ color: '#2bd17e' });
    mapState.marker.setLngLat([lon, lat]).addTo(map);
    if (zoom) map[reduced() ? 'jumpTo' : 'flyTo']({ center: [lon, lat], zoom });
  }
  checkZone(e, n);
}

async function checkZone(e, n) {
  const st = $('pl-st');
  zoneCtl?.abort(); zoneCtl = new AbortController();
  st.className = 'status'; st.textContent = 'Bauzone wird geprüft …';
  try {
    const zones = await zonesAt(e, n, { signal: zoneCtl.signal }), s = zoneStatus(zones);
    st.className = 'status ' + s.level;
    const z = zones[0];
    st.innerHTML = `<b>${esc(s.text)}</b>${z ? `<br><span class="hint">${esc(z.gemeinde)} (${esc(z.kanton)}), LV95 ${Math.round(e)} / ${Math.round(n)}</span>` : ''}`;
  } catch (err) {
    if (err.name !== 'AbortError') { st.className = 'status'; st.textContent = 'Bauzonen-Dienst nicht erreichbar.'; }
  }
}

async function ensureMap() {
  if (mapState || ensureMap.busy) return;
  ensureMap.busy = true;
  const box = $('pl-map');
  try {
    const maplibre = await import('maplibre-gl');
    box.textContent = '';
    const map = new maplibre.Map({ container: box, style: MAP_STYLE, center: [8.23, 46.82], zoom: 7, maxZoom: 19,
      attributionControl: false });
    const attr = document.createElement('div');
    attr.className = 'attr'; attr.textContent = `© swisstopo · ${ATTRIBUTION}`; box.append(attr);
    map.addControl(new maplibre.NavigationControl({ showCompass: false }), 'top-right');
    map.on('click', (ev) => {
      const { lat, lng } = ev.lngLat, { e, n } = wgs84ToLv95(lat, lng);
      showPoint(lat, lng, e, n, 0);
    });
    mapState = { map, maplibre };
    if (!$('pl-zon').checked) map.once('load', () => map.setLayoutProperty('zonen', 'visibility', 'none'));
  } catch {
    box.textContent = 'Karte nicht verfügbar. Suche und Zonen-Check funktionieren weiter.';
  } finally { ensureMap.busy = false; }
}

// ---------- öffentlich ----------
// amount: vorbelegter Kreditbetrag (z.B. calc(D).tot aus costs.js); trigger: Element für den Fokus nach dem Schliessen
export function openPlanning({ tab = 'fin', amount, trigger: t } = {}) {
  if (!dlg) build();
  trigger = t || document.activeElement;
  if (amount != null && !$('pl-amt').value) {
    $('pl-amt').value = Math.round(amount);
    $('pl-amt-h').textContent = 'Vorbelegt aus dem Kostenrechner';
  }
  renderFinance();
  dlg.showModal();
  selectTab(tab);
  mapState?.map.resize();
}
