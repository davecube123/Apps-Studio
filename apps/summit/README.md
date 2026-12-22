# Summit

A private OKR app: yearly objectives, quarterly key results, weekly priorities and a weekly review.
Key results are numbers, milestones, habits or yes/no, scored 0.0 to 1.0 against the pace of the quarter.

Private and unlisted. The guide content is sealed in `data/summit.enc.json` (opened by `lib/vault.js` with the owner's passcode).
Everything the owner enters stays on the phone, encrypted with a key from the sealed file; Settings offers an encrypted backup.
