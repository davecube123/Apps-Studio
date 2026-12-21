# Banks (private)

A private OKR compass for the year, with a bird's-eye view and to-do lists. OKRs are the compass, GTD the engine, constraints the banks.
Unlisted, `noindex`. The plan lives only as `data/plan.enc.json` + `data/vault.json`, unlocked by `lib/vault.js` (identical across the
private apps) with the owner's passcode and an optional quick PIN.

- **Screens:** Compass (rules, quarter, objectives with key results and projects, areas, warnings), Do (capture, clarify, lists),
  Today (morning, counters, evening shutdown), Review (weekly, monthly areas, quarterly reset, history), Plan (edit everything).
- **On the phone:** the plan becomes editable data on first unlock. Everything logged (to-dos, ticks, key-result updates, reviews)
  is stored in IndexedDB (localStorage as a fallback), encrypted with AES-GCM using a random key sealed inside the plan
  (`_stateKey`). Settings → Export / Import writes and reads an encrypted backup with the same key.
- **Re-sealing:** to re-seal the plan, decrypt it with `tools/vault_decrypt.py` and keep its `_stateKey` unchanged.
  Otherwise saved data and backups won't open. Edits made in the app already live on the phone, so a re-seal is rarely needed.
- **Rules the app keeps (warn, never block):** at most 3 objectives, 3 key results each, 7 active projects (3 big). An active project must
  name what it serves. The never-miss-twice cue shows only after two missed days. An "Open" block in the rhythm takes no to-dos.
