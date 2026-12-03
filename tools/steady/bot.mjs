// Steady paper bot: 20-day breakout on four Coins.ph markets (BTC, ETH, SOL, XRP against PHP), daily candles,
// one shared play-money account. No API key, no real money.
// Runs once a day just after the 00:00 UTC daily close (8 AM Philippine time) from .github/workflows/steady-bot.yml.
// Per market, same rules as the Backtest Lab's "20-day breakout" preset: buy at the next open after a close above the
// prior 20-day high while above the 200-day average; stop = entry - 2 x ATR(14); sell at the next open after a close
// below the 50-day average. At most one trade per market, so at most four open at once.
// Sizing, per market (anti-martingale + tilt, set at the growth study's "x2" level, about a third of the
// growth-optimal risk): risk 2% of the account, +1% after each win in a row on that market (max 4%), back to 2% after
// a loss; plus 1% on a clear breakout (close 2%+ above the 20-day high), still max 4%. Spot only: a buy never spends
// more cash than the account holds. 0.25% fee and 0.1% slippage per side.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
const FILE = process.argv[2] || "botdata/state.json", API = "https://api.pro.coins.ph";
const MARKETS = ["BTCPHP", "ETHPHP", "SOLPHP", "XRPPHP"];
const RULES = { markets: MARKETS, name: "20-day breakout · 4 markets", trend: 200, bo: 20, atr: 2, trail: 50, risk: 2, sizing: "anti", step: 1, riskMax: 4, tilt: true, tiltGap: 2, tiltAdd: 1, fee: 0.25, slip: 0.1 };
const START_CASH = 10000, now = Date.now(), r2 = v => Math.round(v * 100) / 100;
const coin = s => s.replace(/PHP$/, "");
let S = existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : null;
const log = (t, msg) => { S.log.push({ t, msg }); S.log = S.log.slice(-300); console.log(new Date(t).toISOString().slice(0, 10), msg); };
const peso = v => "₱" + (Math.abs(v) < 100 ? (+v).toFixed(2) : Math.round(v).toLocaleString("en-US"));
const fresh = () => ({ v: 2, mode: "paper", rules: RULES, startedAt: now, startCash: START_CASH, cash: START_CASH, pos: {}, pending: {}, lastT: 0, trades: [], equity: [], log: [], status: {} });

async function klines(sym) {
  for (const lim of [1000, 500]) {
    const r = await fetch(`${API}/openapi/quote/v1/klines?symbol=${sym}&interval=1d&limit=${lim}`);
    if (r.ok) return (await r.json()).map(c => ({ t: c[0], o: +c[1], h: +c[2], l: +c[3], c: +c[4], closed: c[6] < now }));
    console.log(sym, "klines", lim, r.status, await r.text());
  }
  throw new Error(`Coins.ph ${sym} candles unavailable`);
}
function prep(K) {
  const n = K.length, cl = K.map(k => k.c);
  const sma = p => K.map((_, i) => { if (i < p - 1) return null; let s = 0; for (let j = i - p + 1; j <= i; j++) s += cl[j]; return s / p; });
  const atr = new Array(n).fill(null);
  { let a = null; for (let i = 0; i < n; i++) { const k = K[i], tr = i ? Math.max(k.h - k.l, Math.abs(k.h - K[i - 1].c), Math.abs(k.l - K[i - 1].c)) : k.h - k.l; a = a == null ? tr : (a * 13 + tr) / 14; if (i >= 13) atr[i] = a; } }
  return { K, s50: sma(RULES.trail), s200: sma(RULES.trend), atr, idx: new Map(K.map((k, i) => [k.t, i])) };
}

try {
  const M = {};
  for (const s of MARKETS) M[s] = prep(await klines(s));
  const lastClosed = s => { const K = M[s].K; let i = K.length - 1; while (i >= 0 && !K[i].closed) i--; return i; };
  for (const s of MARKETS) if (lastClosed(s) < RULES.trend + 2) throw new Error(`${s}: only ${lastClosed(s) + 1} closed candles, need ${RULES.trend + 2}`);
  const fee = RULES.fee / 100, slip = RULES.slip / 100;
  const lastPx = (s, t) => { const K = M[s].K; let p = null; for (const k of K) { if (k.t > t) break; if (k.closed) p = k.c; } return p; };
  const value = t => S.cash + Object.entries(S.pos).reduce((a, [s, p]) => a + p.qty * (lastPx(s, t) ?? p.entry), 0);

  if (!S) { S = fresh(); S.lastT = M.BTCPHP.K[lastClosed("BTCPHP") - 1].t; S.equity.push({ t: S.lastT, v: START_CASH }); log(now, `Paper bot started with ${peso(START_CASH)} (play money) on Coins.ph BTC, ETH, SOL and XRP.`); }
  else if (S.v === 1) { // one market (BTC, 1–2% risk) → four markets (2–4% risk)
    const p = S.pos, P = S.pending;
    Object.assign(S, { v: 2, pos: p ? { BTCPHP: p } : {}, pending: P ? { BTCPHP: P } : {}, trades: S.trades.map(t => ({ sym: "BTCPHP", ...t })), status: {} });
    log(now, "Switched to four markets (BTC, ETH, SOL, XRP), one shared account, risk 2% per trade (+1% per win in a row on that market, +1% on a clear breakout, max 4%).");
  }
  const close = (s, px, why, t) => {
    const p = S.pos[s], proceeds = p.qty * px * (1 - fee); S.cash += proceeds;
    const tr = { sym: s, gap: p.gap, rp: p.rp, in: p.t, out: t, entry: r2(p.entry), exit: r2(px), stop: r2(p.stop0), r: +((px - p.entry) / p.risk).toFixed(2), pnl: r2(proceeds - p.cost), why };
    S.trades.push(tr); delete S.pos[s];
    log(t, `${coin(s)}: SOLD at ${peso(px)} (${why}): ${tr.r >= 0 ? "+" : ""}${tr.r}R, ${tr.pnl >= 0 ? "+" : "-"}${peso(Math.abs(tr.pnl))}.`);
  };
  const days = [...new Set(MARKETS.flatMap(s => M[s].K.map(k => k.t)))].filter(t => t > S.lastT).sort((a, b) => a - b);
  for (const t of days) {
    let allClosed = true;
    for (const s of MARKETS) { // pending orders fill at this day's open (also on the day still forming)
      const m = M[s], i = m.idx.get(t); if (i == null) continue; const k = m.K[i], P = S.pending[s];
      if (!k.closed) allClosed = false;
      if (!P) continue; delete S.pending[s];
      if (P.act === "buy" && !S.pos[s]) {
        const entry = k.o * (1 + slip), stop = entry - RULES.atr * P.atr, risk = entry - stop, eq = value(t - 1);
        const T = S.trades.filter(x => x.sym === s); let st = 0; for (let j = T.length - 1; j >= 0 && T[j].r > 0; j--) st++;
        const tilted = RULES.tilt && P.gap >= RULES.tiltGap, rp = Math.min(RULES.risk + st * RULES.step + (tilted ? RULES.tiltAdd : 0), RULES.riskMax);
        const qty = Math.min(eq * rp / 100 / risk, S.cash / (entry * (1 + fee))), cost = qty * entry * (1 + fee);
        if (cost < 50) { log(t, `${coin(s)}: breakout skipped, only ${peso(S.cash)} cash free (Coins.ph minimum order ₱50).`); continue; }
        S.cash -= cost; S.pos[s] = { t, entry, stop, stop0: stop, risk, qty, cost, rp, gap: P.gap };
        log(t, `${coin(s)}: BOUGHT ${+qty.toPrecision(6)} at ${peso(entry)} (${peso(cost)}, ${Math.round(cost / eq * 100)}% of the account). Stop ${peso(stop)}: risking ${peso(qty * risk)} (${+(qty * risk / eq * 100).toFixed(2)}% of the account${st ? `, ${st} win${st > 1 ? "s" : ""} in a row` : ""}${tilted ? ", clear breakout" : ""}${qty * risk / eq * 100 < rp - 0.05 ? `, cut from ${rp}% by the cash left` : ""}).`);
      } else if (P.act === "sell" && S.pos[s]) close(s, k.o * (1 - slip), P.why, t);
    }
    if (!allClosed) break;
    for (const s of MARKETS) {
      const m = M[s], i = m.idx.get(t); if (i == null) continue; const k = m.K[i], p = S.pos[s];
      if (p) {
        if (k.o <= p.stop) close(s, k.o * (1 - slip), "stop (gap)", t);
        else if (k.l <= p.stop) close(s, p.stop * (1 - slip), "stop", t);
        else if (m.s50[i] && k.c < m.s50[i]) { S.pending[s] = { act: "sell", at: t, why: "closed below the 50-day average" }; log(t, `${coin(s)}: closed at ${peso(k.c)}, below the 50-day average (${peso(m.s50[i])}): selling at the next open.`); }
      }
      if (!S.pos[s] && !S.pending[s] && m.s200[i] && m.atr[i] && i >= RULES.bo) {
        let lvl = -Infinity; for (let j = i - RULES.bo; j < i; j++) lvl = Math.max(lvl, m.K[j].h);
        if (k.c > m.s200[i] && k.c > lvl) { const g = (k.c / lvl - 1) * 100; S.pending[s] = { act: "buy", at: t, atr: m.atr[i], gap: +g.toFixed(2) }; log(t, `${coin(s)}: breakout, closed at ${peso(k.c)}, above the 20-day high (${peso(lvl)}, ${g.toFixed(1)}%${g >= RULES.tiltGap ? ", clear" : ""}) and the 200-day average: buying at the next open.`); }
      }
    }
    S.lastT = t; S.equity.push({ t, v: r2(value(t)) });
  }
  S.status = {};
  for (const s of MARKETS) {
    const m = M[s], li = lastClosed(s), k = m.K[li];
    S.status[s] = { t: k.t, close: k.c, price: m.K.at(-1).c, sma50: r2(m.s50[li]), sma200: r2(m.s200[li]), trigger: Math.max(...m.K.slice(li - RULES.bo + 1, li + 1).map(x => x.h)), atr: r2(m.atr[li]), trendUp: k.c > m.s200[li] };
  }
  S.rules = RULES; S.lastRun = now; S.lastError = null; S.runs = (S.runs || 0) + 1;
} catch (e) {
  console.error(e);
  if (!S) S = fresh();
  S.lastError = { t: now, msg: String(e.message || e) }; S.lastRun = now; process.exitCode = 1;
}
mkdirSync(dirname(FILE), { recursive: true });
writeFileSync(FILE, JSON.stringify(S));
