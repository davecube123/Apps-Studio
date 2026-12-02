// Steady paper bot: 20-day breakout on Coins.ph BTC/PHP daily candles. No API key, no real money.
// Runs once a day just after the 00:00 UTC daily close (8 AM Philippine time) from .github/workflows/steady-bot.yml.
// Same rules as the Backtest Lab's "20-day breakout" preset: buy at the next open after a close above the prior
// 20-day high while above the 200-day average; stop = entry - 2 x ATR(14); sell at the next open after a close
// below the 50-day average. Anti-martingale sizing: risk 1% of the account, +0.5% after each win in a row (max 2%),
// back to 1% after a loss; plus 0.5% on a clear breakout (close 2%+ above the 20-day high), still max 2%; 0.25% fee and 0.1% slippage per side.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
const FILE = process.argv[2] || "botdata/state.json", API = "https://api.pro.coins.ph";
const RULES = { sym: "BTCPHP", name: "20-day breakout", trend: 200, bo: 20, atr: 2, trail: 50, risk: 1, sizing: "anti", step: 0.5, riskMax: 2, tilt: true, tiltGap: 2, tiltAdd: 0.5, fee: 0.25, slip: 0.1 };
const START_CASH = 10000, now = Date.now(), r2 = v => Math.round(v * 100) / 100;
let S = existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : null;
const log = (t, msg) => { S.log.push({ t, msg }); S.log = S.log.slice(-300); console.log(new Date(t).toISOString().slice(0, 10), msg); };
const peso = v => "₱" + Math.round(v).toLocaleString("en-US");

async function klines() {
  for (const lim of [1000, 500]) {
    const r = await fetch(`${API}/openapi/quote/v1/klines?symbol=${RULES.sym}&interval=1d&limit=${lim}`);
    if (r.ok) return (await r.json()).map(c => ({ t: c[0], o: +c[1], h: +c[2], l: +c[3], c: +c[4], closed: c[6] < now }));
    console.log("klines", lim, r.status, await r.text());
  }
  throw new Error("Coins.ph candles unavailable");
}

try {
  const K = await klines(), n = K.length, cl = K.map(k => k.c);
  const sma = p => K.map((_, i) => { if (i < p - 1) return null; let s = 0; for (let j = i - p + 1; j <= i; j++) s += cl[j]; return s / p; });
  const s50 = sma(RULES.trail), s200 = sma(RULES.trend), atr = new Array(n).fill(null);
  { let a = null; for (let i = 0; i < n; i++) { const k = K[i], tr = i ? Math.max(k.h - k.l, Math.abs(k.h - K[i - 1].c), Math.abs(k.l - K[i - 1].c)) : k.h - k.l; a = a == null ? tr : (a * 13 + tr) / 14; if (i >= 13) atr[i] = a; } }
  const hh = i => { let m = -Infinity; for (let j = i - RULES.bo; j < i; j++) m = Math.max(m, K[j].h); return m; };
  let li = n - 1; while (li >= 0 && !K[li].closed) li--;
  if (li < RULES.trend + 2) throw new Error(`only ${li + 1} closed candles, need ${RULES.trend + 2}`);
  const fee = RULES.fee / 100, slip = RULES.slip / 100;

  if (!S) {
    S = { v: 1, mode: "paper", rules: RULES, startedAt: now, startCash: START_CASH, cash: START_CASH, pos: null, pending: null, lastT: K[li - 1].t, trades: [], equity: [{ t: K[li - 1].t, v: START_CASH }], log: [] };
    log(now, `Paper bot started with ${peso(START_CASH)} (play money) on Coins.ph BTC/PHP.`);
  }
  const close = (px, why, t) => {
    const p = S.pos, proceeds = p.qty * px * (1 - fee); S.cash += proceeds;
    const tr = { gap: p.gap, rp: p.rp, in: p.t, out: t, entry: r2(p.entry), exit: r2(px), stop: r2(p.stop0), r: +((px - p.entry) / p.risk).toFixed(2), pnl: r2(proceeds - p.cost), why };
    S.trades.push(tr); S.pos = null;
    log(t, `SOLD at ${peso(px)} (${why}): ${tr.r >= 0 ? "+" : ""}${tr.r}R, ${tr.pnl >= 0 ? "+" : "-"}${peso(Math.abs(tr.pnl))}.`);
  };
  for (let i = 0; i < n; i++) {
    const k = K[i]; if (k.t <= S.lastT) continue;
    if (S.pending) { // act at this day's open
      const P = S.pending; S.pending = null;
      if (P.act === "buy" && !S.pos) {
        const entry = k.o * (1 + slip), stop = entry - RULES.atr * P.atr, risk = entry - stop, eq = S.cash;
        let st = 0; for (let j = S.trades.length - 1; j >= 0 && S.trades[j].r > 0; j--) st++; const tilted = RULES.tilt && P.gap >= RULES.tiltGap, rp = Math.min(RULES.risk + st * RULES.step + (tilted ? RULES.tiltAdd : 0), RULES.riskMax);
        const qty = Math.min(eq * rp / 100 / risk, eq / (entry * (1 + fee))), cost = qty * entry * (1 + fee);
        S.cash -= cost; S.pos = { t: k.t, entry, stop, stop0: stop, risk, qty, cost, rp, gap: P.gap };
        log(k.t, `BOUGHT ${qty.toFixed(6)} BTC at ${peso(entry)} (${peso(cost)}, ${Math.round(cost / eq * 100)}% of the account). Stop ${peso(stop)}: risking ${peso(qty * risk)} (${rp}% of the account${st ? ` after ${st} win${st > 1 ? "s" : ""} in a row` : ""}${tilted ? ", clear breakout" : ""}).`);
      } else if (P.act === "sell" && S.pos) close(k.o * (1 - slip), P.why, k.t);
    }
    if (!k.closed) break;
    if (S.pos) {
      if (k.o <= S.pos.stop) close(k.o * (1 - slip), "stop (gap)", k.t);
      else if (k.l <= S.pos.stop) close(S.pos.stop * (1 - slip), "stop", k.t);
      else if (s50[i] && k.c < s50[i]) { S.pending = { act: "sell", at: k.t, why: "closed below the 50-day average" }; log(k.t, `Closed at ${peso(k.c)}, below the 50-day average (${peso(s50[i])}): selling at the next open.`); }
    }
    if (!S.pos && !S.pending && s200[i] && atr[i]) {
      const lvl = hh(i);
      if (k.c > s200[i] && k.c > lvl) { S.pending = { act: "buy", at: k.t, atr: atr[i], gap: +((k.c / lvl - 1) * 100).toFixed(2) }; log(k.t, `Breakout: closed at ${peso(k.c)}, above the 20-day high (${peso(lvl)}, a ${((k.c / lvl - 1) * 100).toFixed(1)}% breakout${k.c / lvl - 1 >= 0.02 ? ", clear" : ""}) and the 200-day average: buying at the next open.`); }
    }
    S.lastT = k.t;
    const v = S.cash + (S.pos ? S.pos.qty * k.c : 0); S.equity.push({ t: k.t, v: r2(v) });
  }
  const k = K[li];
  S.status = { t: k.t, close: k.c, price: K[n - 1].c, sma50: r2(s50[li]), sma200: r2(s200[li]), trigger: Math.max(...K.slice(li - RULES.bo + 1, li + 1).map(x => x.h)), atr: r2(atr[li]), trendUp: k.c > s200[li] };
  S.rules = RULES; S.lastRun = now; S.lastError = null; S.runs = (S.runs || 0) + 1;
} catch (e) {
  console.error(e);
  if (!S) S = { v: 1, mode: "paper", rules: RULES, startedAt: now, startCash: START_CASH, cash: START_CASH, pos: null, pending: null, lastT: 0, trades: [], equity: [], log: [] };
  S.lastError = { t: now, msg: String(e.message || e) }; S.lastRun = now; process.exitCode = 1;
}
mkdirSync(dirname(FILE), { recursive: true });
writeFileSync(FILE, JSON.stringify(S));
