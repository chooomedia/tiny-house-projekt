// Finanzierung (Phase 5): reine Rechenfunktionen ohne DOM und ohne Netzwerk.
// Beträge in derselben Währung wie die Eingabe, Zinssätze in Prozent.

const round2 = (v) => Math.round(v * 100) / 100;

// Monatsrate eines Annuitätendarlehens (Zins p.a., monatlich verrechnet)
export function annuity(principal, ratePct, months) {
  if (!(principal > 0) || !(months > 0)) return 0;
  const r = ratePct / 100 / 12;
  if (r === 0) return principal / months;
  return principal * r / (1 - Math.pow(1 + r, -months));
}

// Monatsrate bei pauschalem Gesamtzins auf das Kapital (z.B. "1 % insgesamt" bei Privatkrediten)
export function flatTotal(principal, totalPct, months) {
  if (!(principal > 0) || !(months > 0)) return 0;
  return principal * (1 + totalPct / 100) / months;
}

// Tilgungsplan (Annuität): je Monat Rate, Zins, Tilgung, Restschuld
export function schedule(principal, ratePct, months) {
  const rate = annuity(principal, ratePct, months), r = ratePct / 100 / 12, rows = [];
  let rest = principal;
  for (let m = 1; m <= months; m++) {
    const interest = rest * r, pay = Math.min(rate, rest + interest), amort = pay - interest;
    rest = Math.max(0, rest - amort);
    rows.push({ month: m, payment: pay, interest, amortization: amort, rest });
  }
  return rows;
}

// Zusammenfassung für das UI: Monatsrate, Gesamtzins, Gesamtrückzahlung (auf Rappen gerundet)
export function summary(principal, ratePct, months, mode = 'annuity') {
  const monthly = mode === 'flat' ? flatTotal(principal, ratePct, months) : annuity(principal, ratePct, months);
  const total = monthly * months;
  return { monthly: round2(monthly), interest: round2(total - principal), total: round2(total) };
}
