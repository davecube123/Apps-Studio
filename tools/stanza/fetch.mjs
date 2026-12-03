// Fetches exact poem texts from Wikisource for Stanza (run on GitHub Actions; the dev sandbox can't reach Wikisource).
// For each query: search the wiki, take the best page, render it and turn the poem HTML into plain lines/stanzas.
import { readFileSync, writeFileSync } from "node:fs";
const Q = JSON.parse(readFileSync(new URL("./queries.json", import.meta.url)));
const UA = { "User-Agent": "StanzaPoetryFetcher/1.0 (personal anthology; GitHub Actions)" };
const api = async (wiki, p) => { const u = `https://${wiki}.wikisource.org/w/api.php?` + new URLSearchParams({ format: "json", formatversion: "2", ...p }); const r = await fetch(u, { headers: UA }); if (!r.ok) throw new Error(r.status + " " + u); return r.json(); };
const ent = s => s.replace(/&nbsp;|&#160;/g, " ").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16))).replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#039;|&apos;/g, "'");
function toText(html) {
  let h = html.replace(/<style[\s\S]*?<\/style>/g, "").replace(/<span[^>]*class="[^"]*(pagenum|ws-pagenum|mw-editsection|reference)[^"]*"[^>]*>[\s\S]*?<\/span>/g, "").replace(/<sup[\s\S]*?<\/sup>/g, "");
  const poems = [...h.matchAll(/<div class="poem"[^>]*>([\s\S]*?)<\/div>/g)].map(m => m[1]);
  if (poems.length) h = poems.join("<p></p>");
  h = h.replace(/<br\s*\/?>/g, "\n").replace(/<\/p>\s*<p[^>]*>/g, "\n\n").replace(/<\/(p|div|h\d|li|tr)>/g, "\n").replace(/<[^>]+>/g, "");
  return ent(h).split("\n").map(l => l.replace(/\s+$/, "").replace(/^\s+/, "")).join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
const out = [];
for (const q of Q) {
  try {
    let title = q.page;
    if (!title) { const s = await api(q.wiki, { action: "query", list: "search", srsearch: q.search, srlimit: "6" }); const hits = s.query.search.map(x => x.title); console.log(`## SEARCH ${q.id}: ${hits.join(" | ")}`); title = hits[0]; }
    const p = await api(q.wiki, { action: "parse", page: title, prop: "text", redirects: "1" });
    const text = toText(p.parse.text);
    out.push({ id: q.id, title: p.parse.title, url: `https://${q.wiki}.wikisource.org/wiki/${encodeURIComponent(p.parse.title.replace(/ /g, "_"))}`, text });
    console.log(`## ${q.id} <${p.parse.title}>\n${text.slice(0, 4000)}\n## END ${q.id}`);
  } catch (e) { console.log(`## FAIL ${q.id}: ${e.message}`); }
  await new Promise(r => setTimeout(r, 400));
}
writeFileSync("stanza-fetch.json", JSON.stringify(out, null, 1));
