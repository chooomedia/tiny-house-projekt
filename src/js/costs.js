// Gemeinsame Kostenlogik (Phase 3): Eine Quelle für den Kostenrechner in
// kosten.html und die Kosten-Sidebar in der 3D-Ansicht. Reine Funktionen ohne
// DOM-Bindung; die Seiten binden das Modul ein.
// Posten, Defaults und q/a-Kennzeichnung (q = belegt/Quelle, a = Annahme)
// stammen aus docs/RECHERCHE.md (Kosten-Richtwerte) und docs/research/*.md.
export const F=[
 ['Grundstück',[
  ['land','Grundstücksfläche (m²)',200,'a','Haus 21 m² plus Grenzabstände, je nach Gemeinde'],
  ['lp','Bodenpreis (CHF/m²)',200,'a','Vergleich: Liedertswil BL 196 (Ø 2021-24), Kanton Jura 150 (2021)'],
  ['nk','Kaufnebenkosten (%)',3,'a','Notar, Grundbuch, Handänderung je nach Kanton']]],
 ['Modul und Import',[
  ['mod','Modul ab Werk (CHF)',25000,'a','Durch die Offerte des Herstellers ersetzen'],
  ['fr','Fracht China bis Grundstück (CHF)',6000,'a','Seefracht-Richtwert ab ca. 2700 USD, dazu Überbreite und Lkw'],
  ['zoll','Zoll (CHF)',0,'a','Industriezölle seit 2024 aufgehoben, Tarif bei tares.ch prüfen'],
  ['mwst','Einfuhr-MWST (%)',8.1,'q','Normalsatz, auf Zollwert inkl. Fracht']]],
 ['Bewilligung und Anpassung',[
  ['pl','Planer, Statik, Energienachweis (CHF)',6000,'a','Baugesuch braucht Pläne nach Schweizer Normen'],
  ['geb','Baubewilligungsgebühr (CHF)',1500,'a','Je nach Gemeinde'],
  ['el','Elektro-Abnahme und Anpassung (CHF)',4000,'a','Sicherheitsnachweis nach NIV durch kontrollberechtigte Person']]],
 ['Aufstellen',[
  ['fu','Fundament, z.B. Schraubfundamente (CHF)',5000,'a',''],
  ['kr','Kran und Montage (CHF)',3000,'a',''],
  ['zu','Zufahrt, Anschlussgebühren (CHF)',5000,'a','']]],
 ['Wasser und Abwasser',[
  ['bt','Brunnen: Bohrtiefe (m)',30,'a','Hydrogeologe klärt die Tiefe'],
  ['bm','Brunnen: Kosten pro Meter (CHF)',200,'a','In DE meist 80-200 EUR/m, Schweiz eher darüber'],
  ['bp','Pumpe, Filter, Ausbau (CHF)',4000,'a',''],
  ['bb','Bohr-/Gewässerschutzbewilligung (CHF)',250,'q','Beispiel SO: Grundgebühr Sondierung CHF 250'],
  ['wa','Wasseranalyse und Aufbereitung (CHF)',1500,'a',''],
  ['ab','Abwasser: Kanalanschluss oder Kleinkläranlage (CHF)',15000,'a','Abwasser gehört zur Erschliessung']]],
 ['Strom (Insel)',[
  ['kwp','PV-Leistung (kWp)',5,'a','Winter beachten: Heizung braucht viel Strom'],
  ['pkwp','Kosten pro kWp (CHF)',2000,'a',''],
  ['kwh','Batteriespeicher (kWh)',15,'a',''],
  ['pkwh','Kosten pro kWh Speicher (CHF)',700,'a','']]],
 ['Reserve',[['res','Reserve (%)',15,'a','Unvorhergesehenes, Nachforderungen der Behörde']]]
];
export const D={};F.forEach(g=>g[1].forEach(r=>D[r[0]]=r[2]));
export const chf=n=>'CHF '+Math.round(n).toLocaleString('de-CH');
// Reine Kalkulation aus einem Werte-Objekt (Keys wie in F/D). groups:
// [Name, Betrag]; q = belegte Posten (Einfuhr-MWST, Bewilligungsgebühr),
// ann = Gesamtkosten abzüglich belegter Posten.
export function calc(w){
 const land=w.land*w.lp,nk=land*w.nk/100;
 const imp=w.mod+w.fr+w.zoll,mw=imp*w.mwst/100;
 const grp=[
  ['Grundstück',land+nk],
  ['Modul und Import',imp+mw],
  ['Bewilligung und Anpassung',w.pl+w.geb+w.el],
  ['Aufstellen',w.fu+w.kr+w.zu],
  ['Wasser und Abwasser',w.bt*w.bm+w.bp+w.bb+w.wa+w.ab],
  ['Strom (Insel)',w.kwp*w.pkwp+w.kwh*w.pkwh]];
 const sub=grp.reduce((a,b)=>a+b[1],0),res=sub*w.res/100,tot=sub+res;
 grp.push(['Reserve',res]);
 const q=mw+w.bb,ann=tot-q;
 return {grp,sub,res,tot,q,ann,noLand:tot-(land+nk)*(1+w.res/100)};
}