# Summit

A minimalist quarterly OKR app: one quarter at a time, up to three objectives (one marked the most important),
two or three numeric key results each (start, target, unit). The main screen is the weekly pulse: update numbers inline,
name the week's single lever and current blocker, log the pulse. At the quarter's end, each key result is marked
Hit, Partial or Miss, you write one lesson, and the quarter moves to a read-only archive.

Private and unlisted. The guide and ready plan are sealed in `data/summit.enc.json` (opened by `lib/vault.js` with the owner's passcode).
Everything the owner enters stays on the phone, encrypted with a key from the sealed file. Export as JSON or Markdown from the menu.
