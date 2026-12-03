// Research for Steady's bot: (1) "trend mode" (adding to winners) and how much of each big bull run is captured;
// (2) fundamental filters on entries. Prints tables to the Actions log. Not used by the app or the bot.
const DAY = 864e5, F = v => v == null || !isFinite(v) ? "–" : (v >= 0 ? "+" : "") + (v * 100).toFixed(1) + "%";
const iso = t => new Date(t).toISOString().slice(0, 10);

async function binance(sym) {
  let out = [], start = Date.UTC(2017, 7, 1);
  for (let i = 0; i < 8; i++) {
    let raw = null;
    for (const h of ["https://data-api.binance.vision", "https://api.binance.com"]) { try { const r = await fetch(`${h}/api/v3/klines?symbol=${sym}&interval=1d&limit=1000&startTime=${start}`); if (r.ok) { raw = await r.json(); break; } } catch {} }
    if (!raw || !raw.length) break;
    raw.forEach(c => out.push({ t: c[0], o: +c[1], h: +c[2], l: +c[3], c: +c[4] }));
    start = raw.at(-1)[0] + DAY; if (raw.length < 1000) break;
  }
  return out.filter(c => c.t + DAY <= Date.now());
}

// ---------- the bot's rules, with optional trend mode (pyramiding) and an entry gate ----------
function sim(D, o) {
  const n = D.length, cl = D.map(d => d.c);
  const sma = p => { const r = new Array(n).fill(null); let s = 0; for (let i = 0; i < n; i++) { s += cl[i]; if (i >= p) s -= cl[i - p]; if (i >= p - 1) r[i] = s / p; } return r; };
  const s200 = sma(200), s50 = sma(50), atr = new Array(n).fill(null);
  { let a = null; for (let i = 0; i < n; i++) { const d = D[i], tr = i ? Math.max(d.h - d.l, Math.abs(d.h - D[i - 1].c), Math.abs(d.l - D[i - 1].c)) : d.h - d.l; a = a == null ? tr : (a * 13 + tr) / 14; if (i >= 13) atr[i] = a; } }
  const fee = .0025, slip = .001;
  let cash = 1, pos = null, pend = null; const trades = [], curve = [];
  const close = (px, t) => { const pr = pos.qty * px * (1 - fee); cash += pr; trades.push({ in: pos.t, out: t, r: (pr - pos.cost) / pos.riskAmt, adds: pos.adds }); pos = null; };
  const riskPct = gap => { let st = 0; for (let j = trades.length - 1; j >= 0 && trades[j].r > 0; j--) st++; return Math.min(1 + st * .5 + (gap >= .02 ? .5 : 0), 2); };
  for (let i = 201; i < n; i++) {
    const d = D[i];
    if (pend) {
      if (pend.t === "buy" && !pos) { const e = d.o * (1 + slip), stop = e - 2 * pend.atr, risk = e - stop, q = Math.min(cash * riskPct(pend.gap) / 100 / risk, cash / (e * (1 + fee))), cost = q * e * (1 + fee); cash -= cost; pos = { t: d.t, qty: q, cost, stop, riskAmt: q * risk, base: risk, first: e, adds: 0, next: e + (o.pyr ? o.pyr.at : 0) * risk }; }
      else if (pend.t === "add" && pos) { const e = d.o * (1 + slip), us = e - 2 * pend.atr, eq = cash + pos.qty * d.o, q = Math.min(eq * (o.pyr.risk || 1) / 100 / (e - us), cash / (e * (1 + fee))); if (q > 0) { cash -= q * e * (1 + fee); pos.qty += q; pos.cost += q * e * (1 + fee); pos.stop = Math.max(pos.stop, o.pyr.raise ? us : -Infinity, o.pyr.be ? pos.first : -Infinity); pos.adds++; pos.next = e + o.pyr.at * pos.base; } }
      else if (pend.t === "sell" && pos) close(d.o * (1 - slip), d.t);
      pend = null;
    }
    if (pos) { if (d.o <= pos.stop) close(d.o * (1 - slip), d.t); else if (d.l <= pos.stop) close(pos.stop * (1 - slip), d.t); }
    if (pos) { if (d.c < s50[i]) pend = { t: "sell" }; else if (o.pyr && pos.adds < o.pyr.max && d.c >= pos.next) pend = { t: "add", atr: atr[i] }; }
    if (!pos && !pend) { let hh = -Infinity; for (let j = i - 20; j < i; j++) hh = Math.max(hh, D[j].h); if (d.c > s200[i] && d.c > hh && (!o.gate || o.gate(d.t, i))) pend = { t: "buy", atr: atr[i], gap: d.c / hh - 1 }; }
    curve.push({ t: d.t, v: cash + (pos ? pos.qty * d.c : 0), btc: pos ? pos.qty * d.c / (cash + pos.qty * d.c) : 0 });
  }
  return { curve, trades };
}
function stats(curve, trades, a, b) {
  const C = curve.filter(p => p.t >= a && p.t < b); if (C.length < 2) return null;
  let pk = -Infinity, mdd = 0; C.forEach(p => { pk = Math.max(pk, p.v); mdd = Math.max(mdd, 1 - p.v / pk); });
  const ret = C.at(-1).v / C[0].v - 1, yrs = (C.at(-1).t - C[0].t) / (365.25 * DAY), T = trades.filter(t => t.in >= a && t.in < b);
  return { ret, cagr: Math.pow(1 + ret, 1 / yrs) - 1, mdd, n: T.length, wr: T.length ? T.filter(t => t.r > 0).length / T.length : 0, avg: T.length ? T.reduce((s, t) => s + t.r, 0) / T.length : 0, expo: C.reduce((s, p) => s + p.btc, 0) / C.length };
}
const row = (name, s) => s ? `${name.padEnd(36)} ret ${F(s.ret).padStart(9)} /yr ${F(s.cagr).padStart(7)} worst ${F(-s.mdd).padStart(7)} trades ${String(s.n).padStart(3)} win ${(s.wr * 100).toFixed(0).padStart(3)}% avg ${s.avg.toFixed(2).padStart(5)}R in BTC ${(s.expo * 100).toFixed(0).padStart(3)}%` : name + ": –";

// ---------- fundamental data ----------
async function getJSON(u) { try { const r = await fetch(u); if (!r.ok) { console.log("  fetch", r.status, u); return null; } return await r.json(); } catch (e) { console.log("  fetch fail", u, e.message); return null; } }
async function getText(u) { try { const r = await fetch(u); if (!r.ok) { console.log("  fetch", r.status, u); return null; } return await r.text(); } catch (e) { console.log("  fetch fail", u, e.message); return null; } }
const dayKey = t => Math.floor(t / DAY);
function lastOnOrBefore(map, t, lagDays = 0) { const k0 = dayKey(t) - lagDays; for (let k = k0; k > k0 - 120; k--) if (map.has(k)) return map.get(k); return null; }

const D = await binance("BTCUSDT");
console.log(`BTC ${D.length} candles ${iso(D[0].t)} → ${iso(D.at(-1).t)}`);
const mvrv = new Map(), fng = new Map(), m2 = new Map(), dff = new Map();
{ let u = "https://community-api.coinmetrics.io/v4/timeseries/asset-metrics?assets=btc&metrics=CapMVRVCur&frequency=1d&page_size=10000&start_time=2016-01-01";
  for (let p = 0; u && p < 5; p++) { const j = await getJSON(u); if (!j) break; (j.data || []).forEach(x => x.CapMVRVCur && mvrv.set(dayKey(Date.parse(x.time)), +x.CapMVRVCur)); u = j.next_page_url; } }
{ const j = await getJSON("https://api.alternative.me/fng/?limit=0&format=json"); (j?.data || []).forEach(x => fng.set(dayKey(+x.timestamp * 1000), +x.value)); }
for (const [id, m] of [["M2SL", m2], ["DFF", dff]]) { const t = await getText(`https://fred.stlouisfed.org/graph/fredgraph.csv?id=${id}`); (t || "").split("\n").slice(1).forEach(l => { const [d, v] = l.split(","); if (d && v && v !== ".") m.set(dayKey(Date.parse(d)), +v); }); }
console.log(`data: MVRV ${mvrv.size} days, Fear&Greed ${fng.size} days, M2 ${m2.size} months, Fed funds ${dff.size} days`);
const m2yoy = t => { const a = lastOnOrBefore(m2, t, 45), b = lastOnOrBefore(m2, t - 365 * DAY, 45); return a && b ? a / b - 1 : null; };
const HALV = ["2016-07-09", "2020-05-11", "2024-04-20"].map(Date.parse);
const sinceHalving = t => { const h = HALV.filter(x => x <= t).at(-1); return h ? (t - h) / DAY : 9999; };

const S0 = D[201].t, SPLIT = Date.parse("2023-01-01"), END = Infinity;
const show = (title, variants) => {
  const res = variants.map(([n, o]) => [n, sim(D, o)]);
  for (const [lbl, a, b] of [["WHOLE HISTORY", S0, END], ["IN SAMPLE (before 2023)", S0, SPLIT], ["OUT OF SAMPLE (2023 on)", SPLIT, END]]) {
    console.log(`\n-- ${title} · ${lbl} --`); res.forEach(([n, r]) => console.log(row(n, stats(r.curve, r.trades, a, b))));
  }
  return res;
};

// ---------- 1. trend mode ----------
const TM = show("TREND MODE", [
  ["current bot (no adds)", {}],
  ["add 1% at +2R, max 1 add, stop to BE", { pyr: { at: 2, max: 1, risk: 1, be: true } }],
  ["add 1% at +2R, max 2 adds, stop to BE", { pyr: { at: 2, max: 2, risk: 1, be: true } }],
  ["add 1% every +1R, max 3, raise stops", { pyr: { at: 1, max: 3, risk: 1, raise: true } }],
  ["add 2% at +2R, max 2 adds, stop to BE", { pyr: { at: 2, max: 2, risk: 2, be: true } }],
]);
// capture of each big bull run and bear market
const at = (C, t) => { let best = C[0]; for (const p of C) { if (p.t <= t) best = p; else break; } return best.v; };
const extreme = (a, b, max) => { let x = null; for (const d of D) if (d.t >= Date.parse(a) && d.t <= Date.parse(b)) if (!x || (max ? d.c > x.c : d.c < x.c)) x = d; return x; };
const runs = [["Bull 2018-19", extreme("2018-11-01", "2019-03-01"), extreme("2019-05-01", "2019-08-01", true)], ["Bull 2020-21", extreme("2020-03-01", "2020-04-01"), extreme("2021-10-01", "2021-12-31", true)], ["Bull 2022-24", extreme("2022-11-01", "2023-01-15"), extreme("2024-02-15", "2024-04-30", true)], ["Bull 2024-25", extreme("2024-07-15", "2024-09-30"), extreme("2024-10-01", "2026-12-01", true)],
  ["Bear 2018", extreme("2017-12-01", "2018-01-15", true), extreme("2018-11-01", "2019-01-31")], ["Bear 2021-22", extreme("2021-10-01", "2021-12-31", true), extreme("2022-11-01", "2023-01-15")]];
const peak25 = runs[3][2]; runs.push(["Fall since " + iso(peak25.t).slice(0, 7), peak25, D.at(-1)]);
console.log("\n-- CAPTURE: account change during each big move (BTC change shown first) --");
for (const [name, a, b] of runs) { if (!a || !b) continue; console.log(`${name.padEnd(22)} ${iso(a.t)} → ${iso(b.t)}  BTC ${F(b.c / a.c - 1).padStart(9)} | ` + TM.map(([n, r]) => `${n.slice(0, 22)}: ${F(at(r.curve, b.t) / at(r.curve, a.t) - 1)}`).join(" | ")); }

// ---------- 2. fundamental filters on entries ----------
const pyrBest = {};
show("FUNDAMENTAL FILTERS (entries only)", [
  ["no filter (current bot)", {}],
  ["MVRV < 3 (not overheated)", { gate: t => { const v = lastOnOrBefore(mvrv, t, 1); return v == null || v < 3; } }],
  ["MVRV < 2.5", { gate: t => { const v = lastOnOrBefore(mvrv, t, 1); return v == null || v < 2.5; } }],
  ["Fear&Greed < 80 (not extreme greed)", { gate: t => { const v = lastOnOrBefore(fng, t, 1); return v == null || v < 80; } }],
  ["Fear&Greed < 70", { gate: t => { const v = lastOnOrBefore(fng, t, 1); return v == null || v < 70; } }],
  ["US M2 growing (YoY > 0)", { gate: t => { const v = m2yoy(t); return v == null || v > 0; } }],
  ["Fed not hiking (rate ≤ 6 months ago)", { gate: t => { const a = lastOnOrBefore(dff, t, 1), b = lastOnOrBefore(dff, t - 182 * DAY, 1); return a == null || b == null || a <= b + 0.1; } }],
  ["Halving cycle: < 18 months after", { gate: t => sinceHalving(t) < 548 }],
]);
