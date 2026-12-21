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
// Kostenmodell der 3D-Seitenleiste (Phase 4, Schritt 12): dieselben Posten und
// Defaults wie oben (D), erweitert um die Bauteile des Konfigurators, multipliziert
// mit den Mengen aus metrics.js quantities(). Alle Zusatzwerte sind Annahmen.
export const F3D=[
 ['kp','Keller pro m³ Rauminhalt (CHF)',1200,'a'],
 ['tp','Spindeltreppe (CHF)',18000,'a'],['ta','Treppenaufbau Glas (CHF)',25000,'a'],
 ['hp','Lärche-Dielen pro m² (CHF)',180,'a'],['fp','Lärche-Fassade pro m² (CHF)',220,'a'],
 ['gp','Glasgeländer pro Laufmeter (CHF)',600,'a'],['ep','Entwässerung pauschal (CHF)',6000,'a'],
 ['sg','Sonnensegel inkl. Beschläge (CHF)',3500,'a'],['stu','Studio-Ausstattung (CHF, Offerte eintragen)',0,'a'],
 ['wp','Bodenfenster begehbar pro m² (CHF)',3000,'a'],['et','Eingangstür (CHF, Offerte einholen)',7500,'a'],
 ['hs','Hebe-Schiebetür pro Element (CHF)',8000,'a'],['gb','Glasboden pro m² (CHF)',2500,'a'],
 ['gw','Kies pro m² (CHF)',60,'a'],['ev','Ladestation inkl. Installation (CHF)',2500,'a'],['zg','Teich mit Wasserfall (CHF)',12000,'a']];
export const D3D={...D};F3D.forEach(r=>D3D[r[0]]=r[2]);
// Gruppen: [Name, Betrag, Mengentext, Ebene für die 3D-Hervorhebung, Wert-Keys]
export function calc3D(w,q){
 const f=(n,d=1)=>n.toFixed(d),grp=[
  ['Grundstück',w.land*w.lp*(1+w.nk/100),'',null,['land','lp','nk']],
  ['Module und Import',q.n*(w.mod+w.fr+w.zoll)*(1+w.mwst/100),q.n+(q.n>1?' Module':' Modul'),null,['mod','fr','zoll','mwst']],
  ['Planung und Bewilligung',w.pl+w.geb+w.el,'',null,['pl','geb','el']],
  ['Fundament und Montage',q.n*(w.fu+w.kr),q.n+' × Fundament und Kran',null,['fu','kr']],
  ['Keller',q.kv*w.kp,q.kv?f(q.kv,0)+' m³':'kein Keller','cellar',['kp']],
  ['Spindeltreppe und Aufbau',q.stair?w.tp+w.ta:0,'',null,['tp','ta']],
  ['Lärche: Dielen und Fassade',q.deck*w.hp+q.wall*w.fp,f(q.deck,0)+' m² Dielen · '+f(q.wall,0)+' m² Fassade',null,['hp','fp']],
  ['Glasgeländer',q.rail*w.gp,f(q.rail)+' m',null,['gp']],
  ['Wasser und Abwasser',w.bt*w.bm+w.bp+w.bb+w.wa+w.ab,'','pipes',['bt','bm','bp','bb','wa','ab']],
  ['Strom (Insel)',w.kwp*w.pkwp+w.kwh*w.pkwh,w.kwp+' kWp · '+w.kwh+' kWh','pipes',['kwp','pkwp','kwh','pkwh']],
  ['Entwässerung',w.ep,'','drain',['ep']],
  ['Sonnensegel',q.sail?w.sg:0,'',null,['sg']],
  ['Mastering-Studio',q.kv?w.stu:0,'Offerte eintragen','cellar',['stu']],
  ['Bodenfenster',q.win*w.wp,f(q.win)+' m²','cellar',['wp']],
  ['Eingangstür',q.entry?w.et:0,'',null,['et']],
  ['Hebe-Schiebetüren',q.slide*w.hs,q.slide+' Elemente',null,['hs']],
  ['Glasboden OG',q.gfl*w.gb,f(q.gfl)+' m²',null,['gb']],
  ['Zufahrt und Anschluss',q.path*w.gw+w.zu,f(q.path,0)+' m² Kies',null,['gw','zu']],
  ['Ladestation',w.ev,'',null,['ev']],
  ['Teich mit Wasserfall',w.zg,'',null,['zg']]];
 const sub=grp.reduce((a,g)=>a+g[1],0),res=sub*w.res/100,tot=sub+res;
 grp.push(['Reserve',res,w.res+' %',null,['res']]);
 const belegt=q.n*(w.mod+w.fr+w.zoll)*w.mwst/100+w.bb;
 return{grp,sub,res,tot,q:belegt,ann:tot-belegt};
}
// Label, Status (q/a) und Hinweis je Key, aus F und F3D
export const META={};F.forEach(g=>g[1].forEach(([k,l,,s,n])=>META[k]={l,s,n}));F3D.forEach(([k,l,,s])=>META[k]={l,s,n:''});
