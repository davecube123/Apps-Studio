// Runs Steady's Backtest Lab engine (copied verbatim from apps/steady/index.html) on real daily history.
import { readFileSync, writeFileSync } from "node:fs";
const DAY = 864e5, html = readFileSync("apps/steady/index.html", "utf8");
const grab = (a, b) => html.slice(html.indexOf(a), html.indexOf(b));
const { runBacktest, statsFor } = new Function("DAY", grab("function runBacktest(", "  const pct = ") + "; return { runBacktest, statsFor };")(DAY);

async function binance(sym) {
  let out = [], start = Date.UTC(2017, 7, 1);
  for (let i = 0; i < 8; i++) {
    let raw = null;
    for (const h of ["https://data-api.binance.vision", "https://api.binance.com"]) { try { const r = await fetch(`${h}/api/v3/klines?symbol=${sym}&interval=1d&limit=1000&startTime=${start}`); if (r.ok) { raw = await r.json(); break; } console.log("  ", h, r.status); } catch (e) { console.log("  ", h, e.message); } }
    if (!raw || !raw.length) break;
    raw.forEach(c => out.push({ t: c[0], o: +c[1], h: +c[2], l: +c[3], c: +c[4], v: +c[5] }));
    start = raw[raw.length - 1][0] + DAY; if (raw.length < 1000) break;
  }
  return out.filter(c => c.t + DAY <= Date.now());
}
const BASE = { trend: 200, entry: "pullback", bo: 20, atr: 2, exit: "target", tr: 2, trail: 50, risk: 1, fee: 0.25, slip: 0.1, split: "2023-01-01" };
const P = {
  "Trend pullback": { trend: 200, entry: "pullback", atr: 2, exit: "target", tr: 2 },
  "20-day breakout": { trend: 200, entry: "breakout", bo: 20, atr: 2, exit: "trail", trail: 50 },
  "Golden cross": { trend: 0, entry: "cross", atr: 3, exit: "cross" } };
const VARIANTS = [["stop 3×ATR", { atr: 3 }], ["stop 1.5×ATR", { atr: 1.5 }], ["target 2.5R", { tr: 2.5 }], ["target 3R", { tr: 3 }], ["trail 20-day", { exit: "trail", trail: 20 }], ["breakout 55-day", { bo: 55 }], ["trend 100-day", { trend: 100 }]];
const f = v => v == null ? "–" : (v >= 0 ? "+" : "") + (v * 100).toFixed(1) + "%";
const line = (name, s) => s ? `${name.padEnd(34)} ret ${f(s.ret).padStart(8)}  /yr ${f(s.cagr).padStart(7)}  worst ${f(-s.mdd).padStart(7)}  trades ${String(s.n).padStart(3)}  win ${(s.wr * 100).toFixed(0).padStart(3)}%  avg ${s.avgR.toFixed(2).padStart(5)}R  PF ${s.pf == null ? "–" : s.pf.toFixed(2)}` : `${name}: no data`;
let md = "";
const log = s => { console.log(s); md += s + "\n"; };
for (const sym of ["BTCUSDT", "ETHUSDT"]) {
  const D = await binance(sym); if (D.length < 400) { log(`${sym}: could not load history (${D.length})`); continue; }
  log(`\n=== ${sym}: ${D.length} daily candles ${new Date(D[0].t).toISOString().slice(0, 10)} → ${new Date(D.at(-1).t).toISOString().slice(0, 10)} · costs 0.25% fee + 0.1% slip per side ===`);
  const sp = Date.parse(BASE.split), all = [];
  const run = (name, R) => { const r = runBacktest(D, R), s0 = r.curve[0].t; const o = { name, all: statsFor(r.curve, r.trades, s0, Infinity), ins: statsFor(r.curve, r.trades, s0, sp), out: statsFor(r.curve, r.trades, sp, Infinity), bhO: statsFor(r.bh, [], sp, Infinity), bhA: statsFor(r.bh, [], s0, Infinity) }; all.push(o); return o; };
  for (const [n, p] of Object.entries(P)) run(n, { ...BASE, ...p });
  const best = [...all].sort((a, b) => (b.out?.avgR ?? -9) * Math.min(1, (b.out?.n ?? 0) / 8) - (a.out?.avgR ?? -9) * Math.min(1, (a.out?.n ?? 0) / 8))[0];
  for (const [n, v] of VARIANTS) run(`${best.name} + ${n}`, { ...BASE, ...P[best.name], ...v });
  for (const [n, v] of [["sizing: fixed 1%", {}], ["sizing: fixed 1.5%", { risk: 1.5 }], ["sizing: fixed 2%", { risk: 2 }], ["sizing: anti-martingale 1→2%", { sizing: "anti", step: 0.5, riskMax: 2 }], ["sizing: anti-martingale 1→3%", { sizing: "anti", step: 0.5, riskMax: 3 }], ["sizing: fixed 1% + tilt", { tilt: true }], ["sizing: anti 1→2% + tilt", { sizing: "anti", step: 0.5, riskMax: 2, tilt: true }]]) run(`breakout ${n}`, { ...BASE, ...P["20-day breakout"], ...v });
  { // signal-strength study: do "stronger" breakouts earn more R?
    const r = runBacktest(D, { ...BASE, ...P["20-day breakout"] }), idx = new Map(D.map((d, i) => [d.t, i]));
    const sm = (i, p) => { let s = 0; for (let j = i - p + 1; j <= i; j++) s += D[j].c; return s / p; };
    const rows = r.trades.map(t => { const i = idx.get(t.in) - 1, d = D[i]; let hh = -Infinity; for (let j = i - 20; j < i; j++) hh = Math.max(hh, D[j].h);
      let va = 0; for (let j = i - 20; j < i; j++) va += D[j].v; va /= 20;
      return { r: t.r, gap: d.c / hh - 1, above200: d.c / sm(i, 200) - 1, slope200: sm(i, 200) / sm(i - 20, 200) - 1, align: sm(i, 50) > sm(i, 200) ? 1 : 0, vol: d.v / va, mom: d.c / D[i - 90].c - 1 }; });
    for (const f of ["gap", "above200", "slope200", "align", "vol", "mom"]) {
      const sorted = [...rows].sort((a, b) => a[f] - b[f]), h = Math.floor(sorted.length / 2), lo = sorted.slice(0, h), hi = sorted.slice(h);
      const avg = a => a.length ? (a.reduce((s, x) => s + x.r, 0) / a.length).toFixed(2) : "–", med = a => { const m = a.map(x => x.r).sort((x, y) => x - y); return m.length ? m[Math.floor(m.length / 2)].toFixed(2) : "–"; };
      const wr = a => a.length ? Math.round(a.filter(x => x.r > 0).length / a.length * 100) : 0;
      log(`STRENGTH ${f.padEnd(9)} weak half: n ${lo.length} avg ${avg(lo)}R med ${med(lo)}R win ${wr(lo)}% | strong half: n ${hi.length} avg ${avg(hi)}R med ${med(hi)}R win ${wr(hi)}%`);
    }
    log("STRENGTH trades: " + rows.map(x => `${x.r.toFixed(1)}R g${(x.gap * 100).toFixed(1)} a${(x.above200 * 100).toFixed(0)} v${x.vol.toFixed(1)}`).join(" · "));
  }
  for (const [n, v] of [["exit: trail 20-day", { trail: 20 }], ["exit: trail 30-day", { trail: 30 }], ["exit: trail 50-day", { trail: 50 }], ["exit: trail 100-day", { trail: 100 }], ["exit: target 2R", { exit: "target", tr: 2 }], ["exit: target 3R", { exit: "target", tr: 3 }], ["exit: target 5R", { exit: "target", tr: 5 }], ["exit: target 10R", { exit: "target", tr: 10 }]]) run(`breakout+anti+tilt ${n}`, { ...BASE, ...P["20-day breakout"], sizing: "anti", step: 0.5, riskMax: 2, tilt: true, ...v });
  for (const [n, v] of [["stop 1×ATR", { atr: 1 }], ["stop 1.5×ATR", { atr: 1.5 }], ["stop 2×ATR", { atr: 2 }], ["stop 2.5×ATR", { atr: 2.5 }], ["stop 3×ATR", { atr: 3 }], ["stop 4×ATR", { atr: 4 }], ["stop 2×ATR + breakeven at 1R", { be: 1 }], ["stop 2×ATR + breakeven at 2R", { be: 2 }], ["stop 2×ATR + breakeven at 3R", { be: 3 }]]) run(`BAT ${n}`, { ...BASE, ...P["20-day breakout"], sizing: "anti", step: 0.5, riskMax: 2, tilt: true, ...v });
  log(`buy & hold: whole ${f(all[0].bhA.ret)} worst ${f(-all[0].bhA.mdd)} | out-of-sample ${f(all[0].bhO.ret)} worst ${f(-all[0].bhO.mdd)}`);
  for (const k of ["all", "ins", "out"]) { log(`-- ${{ all: "WHOLE HISTORY", ins: "IN SAMPLE (before 2023)", out: "OUT OF SAMPLE (2023 on)" }[k]} --`); all.forEach(o => log(line(o.name, o[k]))); }
}
// Coins.ph public API check for the coming bot
for (const u of ["https://api.pro.coins.ph/openapi/v1/ping", "https://api.pro.coins.ph/openapi/v1/exchangeInfo?symbol=BTCPHP", "https://api.pro.coins.ph/openapi/quote/v1/klines?symbol=BTCPHP&interval=1d&limit=3"]) {
  try { const r = await fetch(u); const t = await r.text(); log(`\nCOINS.PH ${u} → ${r.status} ${t.slice(0, 600)}`); } catch (e) { log(`\nCOINS.PH ${u} → ERROR ${e.message}`); }
}
writeFileSync("backtest-report.txt", md);
