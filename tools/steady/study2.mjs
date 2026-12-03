// Research for Steady's bot: diversification (several Coins.ph markets sharing one account) and a
// volatility-targeted trend sleeve. Prints tables to the Actions log. Not used by the app or the bot.
const DAY = 864e5, F = v => v == null || !isFinite(v) ? "–" : (v >= 0 ? "+" : "") + (v * 100).toFixed(1) + "%";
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
function prep(D) {
  const n = D.length, cl = D.map(d => d.c);
  const sma = p => { const r = new Array(n).fill(null); let s = 0; for (let i = 0; i < n; i++) { s += cl[i]; if (i >= p) s -= cl[i - p]; if (i >= p - 1) r[i] = s / p; } return r; };
  const s200 = sma(200), s50 = sma(50), atr = new Array(n).fill(null), vol = new Array(n).fill(null);
  { let a = null; for (let i = 0; i < n; i++) { const d = D[i], tr = i ? Math.max(d.h - d.l, Math.abs(d.h - D[i - 1].c), Math.abs(d.l - D[i - 1].c)) : d.h - d.l; a = a == null ? tr : (a * 13 + tr) / 14; if (i >= 13) atr[i] = a; } }
  for (let i = 31; i < n; i++) { let s = 0, s2 = 0; for (let j = i - 29; j <= i; j++) { const r = Math.log(cl[j] / cl[j - 1]); s += r; s2 += r * r; } const m = s / 30; vol[i] = Math.sqrt((s2 / 30 - m * m) * 365); }
  const idx = new Map(D.map((d, i) => [d.t, i]));
  return { D, s200, s50, atr, vol, idx };
}

// ---- entry signals: each looks only at candles up to day i ----
const pivots = (a, k) => a["piv" + k] ||= a.D.map((d, j) => { if (j < k || j + k >= a.D.length) return false; for (let x = j - k; x <= j + k; x++) if (a.D[x].h > d.h) return false; return true; }).flatMap((v, j) => v ? [j] : []);
const ENTRY = {
  donch: (a, i, n = 20) => { let hh = -Infinity; for (let j = i - n; j < i; j++) hh = Math.max(hh, a.D[j].h); return a.D[i].c > hh ? { gap: a.D[i].c / hh - 1 } : null; },
  // horizontal resistance: the most recent confirmed swing high (k days each side) within `look` days; buy on the close that crosses it
  swing: (k, look = 120) => (a, i) => { const P = pivots(a, k).filter(j => j + k <= i - 1 && j >= i - look); if (!P.length) return null; const lvl = a.D[P.at(-1)].h; return a.D[i].c > lvl && a.D[i - 1].c <= lvl ? { gap: a.D[i].c / lvl - 1 } : null; },
  // strongest resistance: the highest swing high in `look` days that price has touched at least twice (within `tol` %)
  zone: (k, look = 180, tol = 0.02) => (a, i) => { const P = pivots(a, k).filter(j => j + k <= i - 1 && j >= i - look).map(j => a.D[j].h); let best = null; for (const h of P) { const n = P.filter(x => Math.abs(x / h - 1) <= tol).length; if (n >= 2 && (best == null || h > best)) best = h; } if (best == null) return null; return a.D[i].c > best && a.D[i - 1].c <= best ? { gap: a.D[i].c / best - 1 } : null; },
  // falling trend line through the last two swing highs (the newer one lower); buy on the close that crosses above it
  tline: (k, look = 250) => (a, i) => { const P = pivots(a, k).filter(j => j + k <= i - 1 && j >= i - look); if (P.length < 2) return null; const j1 = P.at(-2), j2 = P.at(-1), h1 = a.D[j1].h, h2 = a.D[j2].h; if (h2 >= h1) return null; const sl = (h2 - h1) / (j2 - j1), L = x => h2 + sl * (x - j2); return a.D[i].c > L(i) && a.D[i - 1].c <= L(i - 1) ? { gap: a.D[i].c / L(i) - 1 } : null; },
  // regression channel of the last n closes; buy on a close above the upper band (m standard deviations)
  chan: (n, m) => (a, i) => { if (i < n) return null; let sx = 0, sy = 0, sxy = 0, sxx = 0; for (let x = 0; x < n; x++) { const y = Math.log(a.D[i - n + x].c); sx += x; sy += y; sxy += x * y; sxx += x * x; } const b = (n * sxy - sx * sy) / (n * sxx - sx * sx), c0 = (sy - b * sx) / n; let r2 = 0; for (let x = 0; x < n; x++) r2 += (Math.log(a.D[i - n + x].c) - c0 - b * x) ** 2; const up = Math.exp(c0 + b * n + m * Math.sqrt(r2 / n)); return a.D[i].c > up ? { gap: a.D[i].c / up - 1 } : null; },
};
// One shared account trading the bot's rules on several markets, plus an optional vol-targeted trend sleeve on BTC.
function port(A, o) {
  const fee = .0025, slip = .001, days = [...new Set(A.flatMap(a => a.D.map(d => d.t)))].sort((x, y) => x - y);
  let cash = 1; const pos = {}, pend = {}, trades = [], curve = []; let sleeve = 0; // sleeve = BTC qty held by the sleeve
  const val = t => cash + sleeve * px(A[0], t) + Object.entries(pos).reduce((s, [k, p]) => s + p.qty * px(A.find(a => a.sym === k), t), 0);
  const px = (a, t) => { const i = a.idx.get(t); if (i != null) return a.D[i].c; let lo = 0, hi = a.D.length - 1, b = 0; while (lo <= hi) { const m = (lo + hi) >> 1; if (a.D[m].t <= t) { b = m; lo = m + 1; } else hi = m - 1; } return a.D[b].c; };
  const close = (a, x, t) => { const p = pos[a.sym], rest = p.qty * x * (1 - fee), pr = rest + (p.part || 0); cash += rest; trades.push({ sym: a.sym, in: p.t, out: t, r: (pr - p.cost) / p.riskAmt }); delete pos[a.sym]; };
  const riskPct = (a, gap) => { if (!o.anti?.includes(a.sym)) return Math.min((o.fixed || 1) + (gap >= .02 ? .5 : 0), Math.max(2, (o.fixed || 1) + .5)); const T = trades.filter(x => x.sym === a.sym); let st = 0; for (let j = T.length - 1; j >= 0 && T[j].r > 0; j--) st++; const k = o.scale || 1; return Math.min((1 + st * .5 + (gap >= .02 ? .5 : 0)) * k, 2 * k); };
  for (const t of days) {
    for (const a of A) {
      const i = a.idx.get(t); if (i == null || i < 201) continue; const d = a.D[i], P = pend[a.sym];
      if (P) {
        if (P.t === "buy" && !pos[a.sym]) { const e = d.o * (1 + slip), stop = e - 2 * P.atr, risk = e - stop, eq = val(t - DAY), q = Math.min(eq * riskPct(a, P.gap) / 100 / risk, cash / (e * (1 + fee))); if (q * e > 1e-6) { const cost = q * e * (1 + fee); cash -= cost; pos[a.sym] = { t, qty: q, cost, stop, riskAmt: q * risk, entry: e }; } }
        else if (P.t === "sell" && pos[a.sym]) close(a, d.o * (1 - slip), t);
        delete pend[a.sym];
      }
      const p = pos[a.sym];
      if (p) { if (d.o <= p.stop) close(a, d.o * (1 - slip), t); else if (d.l <= p.stop) close(a, p.stop * (1 - slip), t); }
      if (pos[a.sym] && o.tp && !pos[a.sym].tpDone) { const q = pos[a.sym], R0 = q.riskAmt / q.qty, lvl = q.entry + o.tp.r * R0; // take part of the profit at a fixed R
        if (d.h >= lvl) { const px0 = Math.max(lvl, d.o) * (1 - slip), sq = q.qty * o.tp.f; cash += sq * px0 * (1 - fee); q.part = (q.part || 0) + sq * px0 * (1 - fee); q.qty -= sq; q.tpDone = true; if (o.tp.be) q.stop = Math.max(q.stop, q.entry); if (o.tp.f >= 1) { trades.push({ sym: a.sym, in: q.t, out: t, r: (q.part - q.cost) / q.riskAmt }); delete pos[a.sym]; } } }
      if (pos[a.sym]) { const q = pos[a.sym], X = o.exit || {}; q.hh = Math.max(q.hh || 0, d.h);
        if (X.chand) q.stop = Math.max(q.stop, q.hh - X.chand * a.atr[i]); // chandelier: stop trails the highest high since entry
        let out = X.chand && X.only ? false : d.c < a.s50[i];
        if (X.donch) { let ll = Infinity; for (let j = i - X.donch; j < i; j++) ll = Math.min(ll, a.D[j].l); out = X.only ? d.c < ll : out || d.c < ll; }
        if (X.sma) out = X.only ? d.c < X.smaArr(a)[i] : out;
        if (out) pend[a.sym] = { t: "sell" }; }
      if (!pos[a.sym] && !pend[a.sym]) { const sig = (o.entry || ENTRY.donch)(a, i); if (sig && d.c > a.s200[i]) pend[a.sym] = { t: "buy", atr: a.atr[i], gap: sig.gap }; }
    }
    if (o.sleeve) { // weekly rebalance of a BTC trend sleeve: hold when above the 200-day, sized to a volatility target
      const a = A[0], i = a.idx.get(t);
      if (i != null && i >= 201 && new Date(t).getUTCDay() === 1) {
        const d = a.D[i], eq = val(t), want = d.c > a.s200[i] && a.vol[i] ? Math.min(o.sleeve.cap, o.sleeve.vt / a.vol[i]) * eq / d.c : 0, diff = want - sleeve;
        if (Math.abs(diff * d.c) > eq * .03) { if (diff > 0) { const q = Math.min(diff, cash / (d.c * (1 + fee + slip))); cash -= q * d.c * (1 + fee + slip); sleeve += q; } else { cash += -diff * d.c * (1 - fee - slip); sleeve += diff; } }
      }
    }
    const v = val(t), inv = v - cash; curve.push({ t, v, expo: inv / v });
  }
  return { curve, trades };
}
function stats(curve, trades, a, b) {
  const C = curve.filter(p => p.t >= a && p.t < b); if (C.length < 2) return null;
  let pk = -Infinity, mdd = 0; C.forEach(p => { pk = Math.max(pk, p.v); mdd = Math.max(mdd, 1 - p.v / pk); });
  const ret = C.at(-1).v / C[0].v - 1, yrs = (C.at(-1).t - C[0].t) / (365.25 * DAY), cagr = Math.pow(1 + ret, 1 / yrs) - 1, T = trades.filter(t => t.in >= a && t.in < b);
  const rs = []; for (let i = 1; i < C.length; i++) rs.push(C[i].v / C[i - 1].v - 1); const m = rs.reduce((s, x) => s + x, 0) / rs.length, sd = Math.sqrt(rs.reduce((s, x) => s + (x - m) ** 2, 0) / rs.length);
  return { ret, cagr, mdd, n: T.length, sharpe: sd ? m / sd * Math.sqrt(365) : 0, expo: C.reduce((s, p) => s + p.expo, 0) / C.length };
}
const row = (n, s) => s ? `${n.padEnd(42)} ret ${F(s.ret).padStart(9)} /yr ${F(s.cagr).padStart(7)} worst ${F(-s.mdd).padStart(7)} yr/worst ${(s.cagr / s.mdd).toFixed(2).padStart(5)} sharpe ${s.sharpe.toFixed(2).padStart(5)} trades ${String(s.n).padStart(3)} invested ${(s.expo * 100).toFixed(0).padStart(3)}%` : n + ": –";

const syms = ["BTCUSDT", "ETHUSDT", "SOLUSDT", "XRPUSDT"], A = [];
for (const s of syms) { const D = await binance(s); console.log(s, D.length, "days"); A.push({ sym: s, ...prep(D) }); }
const corr = (a, b) => { const m = new Map(a.D.map((d, i) => [d.t, i ? d.c / a.D[i - 1].c - 1 : 0])), x = [], y = []; b.D.forEach((d, i) => { if (i && m.has(d.t) && d.t >= Date.parse("2021-01-01")) { x.push(m.get(d.t)); y.push(d.c / b.D[i - 1].c - 1); } }); const mx = x.reduce((s, v) => s + v, 0) / x.length, my = y.reduce((s, v) => s + v, 0) / y.length; let sxy = 0, sxx = 0, syy = 0; x.forEach((v, i) => { sxy += (v - mx) * (y[i] - my); sxx += (v - mx) ** 2; syy += (y[i] - my) ** 2; }); return sxy / Math.sqrt(sxx * syy); };
console.log("daily return correlation with BTC since 2021:", A.slice(1).map(a => `${a.sym} ${corr(A[0], a).toFixed(2)}`).join(", "));
const B = A[0], E = A[1], S = A[2], X = A[3];
const V = [
  ["BTC only (current bot)", [B], { anti: ["BTCUSDT"] }],
  ["BTC + ETH", [B, E], { anti: ["BTCUSDT"] }],
  ["BTC + ETH + SOL", [B, E, S], { anti: ["BTCUSDT"] }],
  ["BTC + ETH + SOL + XRP", [B, E, S, X], { anti: ["BTCUSDT"] }],
  ["BTC bot + BTC trend sleeve (vol 15%, cap 40%)", [B], { anti: ["BTCUSDT"], sleeve: { vt: .15, cap: .4 } }],
  ["BTC+ETH bot + BTC trend sleeve (15%, 40%)", [B, E], { anti: ["BTCUSDT"], sleeve: { vt: .15, cap: .4 } }],
];
V.length = 0; V.push(
  ["20-day high breakout (current)", [B, E, S, X], { anti: ["BTCUSDT", "ETHUSDT", "SOLUSDT", "XRPUSDT"], scale: 2, entry: ENTRY.donch }],
  ["swing-high resistance, swings 3d", [B, E, S, X], { anti: ["BTCUSDT", "ETHUSDT", "SOLUSDT", "XRPUSDT"], scale: 2, entry: ENTRY.swing(3) }],
  ["swing-high resistance, swings 5d", [B, E, S, X], { anti: ["BTCUSDT", "ETHUSDT", "SOLUSDT", "XRPUSDT"], scale: 2, entry: ENTRY.swing(5) }],
  ["swing-high resistance, swings 10d", [B, E, S, X], { anti: ["BTCUSDT", "ETHUSDT", "SOLUSDT", "XRPUSDT"], scale: 2, entry: ENTRY.swing(10) }],
  ["resistance touched 2+ times, swings 5d", [B, E, S, X], { anti: ["BTCUSDT", "ETHUSDT", "SOLUSDT", "XRPUSDT"], scale: 2, entry: ENTRY.zone(5) }],
  ["resistance touched 2+ times, swings 10d", [B, E, S, X], { anti: ["BTCUSDT", "ETHUSDT", "SOLUSDT", "XRPUSDT"], scale: 2, entry: ENTRY.zone(10) }],
  ["falling trend line break, swings 3d", [B, E, S, X], { anti: ["BTCUSDT", "ETHUSDT", "SOLUSDT", "XRPUSDT"], scale: 2, entry: ENTRY.tline(3) }],
  ["falling trend line break, swings 5d", [B, E, S, X], { anti: ["BTCUSDT", "ETHUSDT", "SOLUSDT", "XRPUSDT"], scale: 2, entry: ENTRY.tline(5) }],
  ["falling trend line break, swings 10d", [B, E, S, X], { anti: ["BTCUSDT", "ETHUSDT", "SOLUSDT", "XRPUSDT"], scale: 2, entry: ENTRY.tline(10) }],
  ["regression channel 20d, 1.5 sd", [B, E, S, X], { anti: ["BTCUSDT", "ETHUSDT", "SOLUSDT", "XRPUSDT"], scale: 2, entry: ENTRY.chan(20, 1.5) }],
  ["regression channel 20d, 2 sd", [B, E, S, X], { anti: ["BTCUSDT", "ETHUSDT", "SOLUSDT", "XRPUSDT"], scale: 2, entry: ENTRY.chan(20, 2) }],
  ["regression channel 50d, 1.5 sd", [B, E, S, X], { anti: ["BTCUSDT", "ETHUSDT", "SOLUSDT", "XRPUSDT"], scale: 2, entry: ENTRY.chan(50, 1.5) }],
  ["regression channel 50d, 2 sd", [B, E, S, X], { anti: ["BTCUSDT", "ETHUSDT", "SOLUSDT", "XRPUSDT"], scale: 2, entry: ENTRY.chan(50, 2) }],
  ["regression channel 100d, 2 sd", [B, E, S, X], { anti: ["BTCUSDT", "ETHUSDT", "SOLUSDT", "XRPUSDT"], scale: 2, entry: ENTRY.chan(100, 2) }]);
const R = V.map(([n, a, o]) => [n, port(a, o)]);
for (const [lbl, a, b] of [["WHOLE (from 2018-03)", Date.parse("2018-03-06"), Infinity], ["2018-03 to 2022", Date.parse("2018-03-06"), Date.parse("2023-01-01")], ["OUT OF SAMPLE (2023 on)", Date.parse("2023-01-01"), Infinity]]) {
  console.log(`\n-- ENTRIES, 4 markets, 2-4% risk · ${lbl} --`); R.forEach(([n, r]) => console.log(row(n, stats(r.curve, r.trades, a, b))));
}
console.log("\nNote: SOL starts trading Aug 2020, so it only joins from 2021.");
for (const s of ["BTCPHP", "ETHPHP", "SOLPHP", "XRPPHP"]) { try { const r = await fetch(`https://api.pro.coins.ph/openapi/v1/exchangeInfo?symbol=${s}`), j = await r.json(), x = (j.symbols || [])[0]; const k = await (await fetch(`https://api.pro.coins.ph/openapi/quote/v1/ticker/24hr?symbol=${s}`)).json(); console.log(`COINS.PH ${s}: ${x ? x.status : "not listed (" + r.status + ")"} · 24h volume ₱${Math.round(+k.quoteVolume || 0).toLocaleString("en-US")}`); } catch (e) { console.log(`COINS.PH ${s}: error ${e.message}`); } }
