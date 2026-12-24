# Apps Studio 🧪

A playground for random, experimental, and occasionally ridiculous little apps.
No roadmap, no theme. If it sounds fun, it goes here.

Every app is a **PWA** (Progressive Web App) served by **GitHub Pages**, so you can open it
on your phone and install it to your home screen, where it works offline.

The hub page (the site root) is installable too and opens offline. Its **Save all apps for offline** button installs
every listed app's offline copy at once (about 15 MB), so each app opens without a connection even if it was never
opened before; saved apps keep themselves up to date whenever you visit the hub online.

## Layout

```
index.html            Gallery page that links to every app
apps/
  _template/          Copy this to start a new app (already a PWA)
  <app-name>/         One folder per app, self-contained
    index.html
    manifest.webmanifest   Install metadata (name, colours, icons)
    sw.js                  Service worker for offline use
    icons/                 App icons
    README.md              (optional) what it is, how to run it
```

## Rules of the studio

1. **One folder per app** under `apps/`, named in `kebab-case`.
2. **Self-contained.** An app shouldn't depend on another app's files.
3. **Any stack is fine.** Plain HTML/JS is the default because it runs anywhere
   with zero setup, but an app can bring its own `package.json`, Python, etc.
   If it needs setup, put the steps in that app's `README.md`.
4. **Register it** in the `APPS` list in `index.html` so it shows up in the gallery.

## Starting a new app

```bash
cp -r apps/_template apps/my-weird-idea
```

Then:

1. Edit `apps/my-weird-idea/index.html`.
2. In `manifest.webmanifest`, set `name`, `short_name` and the colours.
3. Replace the placeholder icons in `icons/`.
4. List any extra files in `SHELL` inside `sw.js`.
5. Add an entry to the `APPS` list in the root `index.html`.

Whenever you change an app, bump `VERSION` in its `sw.js` so installed copies update.

## Publishing with GitHub Pages

1. On GitHub, open **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**, pick the branch, keep `/ (root)`, and save.
3. After a minute the studio is live at `https://<your-username>.github.io/<repo-name>/`, and each
   app is at `…/apps/<app-name>/`.

To install an app on your phone, open its page and then:
- **Android (Chrome):** tap *Install app* (also under Settings in Tao Reader) or ⋮ → *Add to Home screen*.
- **iPhone (Safari):** tap Share → *Add to Home Screen*.

`.nojekyll` at the root tells Pages to serve the files as they are.

## Running locally

Static apps: just open `index.html` in a browser, or serve the repo:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Apps

Live at **https://davecube123.github.io/Apps-Studio/**

| App | What it does |
| --- | --- |
| [Excuse Generator](apps/excuse-generator/) | Produces a fresh, highly specific excuse for whatever you didn't do. |
| [Tao Reader](apps/tao-reader/) | The Tao Te Ching chapter by chapter with an old-paper look: Roman-numeral chapters, the Chinese original in vertical brush script, Richard Wilhelm (German and an English rendering), and slots for your own copies of Feng & English, Ch'u Ta-Kao, Le Guin, Heider and Bynner (kept on-device). Compare view, draw a verse, read-aloud. Installable PWA. |
| [Little Pages](apps/little-pages/) | Read your own EPUB/PDF/TXT books, with habit-building features grounded in behaviour science. Installable PWA. |
| [My I Ching](apps/i-ching-book/) ([open](https://davecube123.github.io/Apps-Studio/apps/i-ching-book/)) | Learn the 64 hexagrams by writing your own Book of Changes: readings, reflections, spaced practice, printable book. Installable PWA. |
| [Daily Way](apps/daily-way/) ([open](https://davecube123.github.io/Apps-Studio/apps/daily-way/)) | A 20-minute daily practice with the Tao Te Ching, I Ching, Golden Flower and Chuang Tzu: recall, read, capture, connect, sit, carry. Installable PWA. |
| [Commonplace](apps/commonplace/) ([open](https://davecube123.github.io/Apps-Studio/apps/commonplace/)) | A beautiful reader for your own books (original PDF pages, turned pages for EPUB, real contents, search, bookmarks): quote passages with tags and notes, then open any quote at its exact page. Installable PWA. |
| [Book of Changes](apps/book-of-changes/) ([open](https://davecube123.github.io/Apps-Studio/apps/book-of-changes/)) | The I Ching in plain modern language: cast a hexagram with yarrow stalks and read an original rendition of all 64 (Judgment, Image, every line, explained), or browse and study any hexagram. Installable PWA. |
| [Noticing](apps/noticing/) ([open](https://davecube123.github.io/Apps-Studio/apps/noticing/)) | Train visual attention two minutes a day: a daily real-world mission, adaptive look-and-recall and spot-the-change drills, and an observation journal that checks how well your confidence matches reality. Installable PWA. |
| [Ashes and Gold](apps/ashes-and-gold/) ([open](https://davecube123.github.io/Apps-Studio/apps/ashes-and-gold/)) | A wordless story game about a man's journey from boyhood to elderhood, built on the public-domain Iron John tale: each of nine chapters is one feeling carried by one small interaction. Installable PWA. |
| [Living Window](apps/living-window/) ([open](https://davecube123.github.io/Apps-Studio/apps/living-window/)) | A quiet window onto an original generated landscape that follows the real sun, moon and (optionally) your weather, with generated music and nature sounds, a day scrubber and a sleep fade-out. Installable PWA. |
| [Song of Songs](apps/song-of-songs/) ([open](https://davecube123.github.io/Apps-Studio/apps/song-of-songs/)) | The Song of Songs in an original modern translation with a full commentary (about 40,000 words): every passage with its Hebrew words, how Jewish and Christian readers and modern scholars have read it, what it means for love, the body and inner life, and a question to sit with. Themes, search, quotes and notes. Installable PWA. |
| [Woodshed](apps/woodshed/) ([open](https://davecube123.github.io/Apps-Studio/apps/woodshed/)) | A practice recorder for guitar and voice: raw-mic recording with a level meter, count-in and metronome, markers, takes organised by song with lyrics and chords, a player with A–B loop and slow-down, a tuner, and a practice log. Installable PWA. |
| [Kasama](apps/kasama/) ([open](https://davecube123.github.io/Apps-Studio/apps/kasama/)) | A Taglish companion for the girlfriend of a friend with psychosis (for her only, optional PIN). A daily way to be close to him, lessons, LEAP scripts and practice, his next consult, step-by-step help in El Nido and Palawan (AICS, free medicines, PWD ID, Malasakit, PhilHealth), a fund tracker, a plan for heavy days, a daily psalm in Tagalog and English, and caregiver self-care. Installable PWA. |
| [Kalinga](apps/kalinga/) ([open](https://davecube123.github.io/Apps-Studio/apps/kalinga/)) | A Taglish guide for the family caring at home for a friend with psychosis, written from a friend who cares: what is really happening (not laziness, drugs or their fault), what to say instead of scolding, how to calm themselves first, what to tell neighbours, why to join his consult, step-by-step help in El Nido and Palawan, a plan for heavy days, pages for parents and siblings, and a daily psalm. Optional PIN. Installable PWA. |
| [Sixty-Four Tales](apps/sixty-four-tales/) ([open](https://davecube123.github.io/Apps-Studio/apps/sixty-four-tales/)) | A traditional tale for each of the 64 I Ching hexagrams, from China, Japan, Korea, the Philippines, India, Tibet, Persia, the Bible and Talmud, Greece and Rome, Europe, Africa, the Cherokee and Polynesia, retold in new words to be told aloud. Each has a second tale, notes on when and how to tell it, the lesson hidden behind a tap, a rehearsal mode with beats and a timer, coin casting, spaced-repetition practice and a journal of tellings. Installable PWA. |
| [Allez](apps/allez/) ([open](https://davecube123.github.io/Apps-Studio/apps/allez/)) | Conversational French, fast: an adaptive diagnosis (listening, dictation, grammar, sentence repetition, spoken answers) giving CEFR levels per skill and weak spots, then a daily 25-minute session built from it: ear training, spoken phrases with spaced repetition, dialogues one step above your level, voice role plays (daily life, social, dating), lessons on weak spots and a one-minute fluency talk. Original content, French voices and speech recognition in the browser. Installable PWA. |
| [Ember](apps/ember/) ([open](https://davecube123.github.io/Apps-Studio/apps/ember/)) | Track cigarettes in one tap and cut down gently: a 3-minute ride-it-out craving timer with paced breathing, trigger tags and insights (peak hours, top triggers, first cigarette), a daily budget that steps down to a quit date, if-then plans, money saved, a smoke-free counter with the health recovery timeline, and daily evidence-informed nudges. Installable PWA. |
| [Roam](apps/roam/) ([open](https://davecube123.github.io/Apps-Studio/apps/roam/)) | A minimal travel companion for Thailand and the Philippines (switch in Basics; each country keeps its own trip): an interactive map with photo pins and region filters, 48 hand-picked places with short guides, eat/do/night tips, events, a crowd estimate for right now, an A-to-B finder (fastest, cheapest, best), a costed trip planner, a province map with English labels, and country basics. Installable PWA; one data file per country. Philippines: 33 places in 7 regions, 26 towns, 61 routes, 84 events, pesos. |
| [Sunzi](apps/sunzi/) ([open](https://davecube123.github.io/Apps-Studio/apps/sunzi/)) | Sunzi's *Art of War* kept simple: all 13 chapters in an original English rendering, a note on daily living under every verse, and 65 tales from history and legend (five per chapter) that bring the principles to life. Day and night themes. Installable PWA. |
| [Astra](apps/astra/) ([open](https://davecube123.github.io/Apps-Studio/apps/astra/)) | Astrology for power, abundance, love and sex. Casts your real tropical birth chart (Astronomy Engine, whole sign houses, 7,000+ birthplaces with time zones), then reads today's transits and Moon into a score and guidance for each domain, with your best planetary hours, the best days in the next 30, your natal blueprint, practices, the sky ahead (ingresses, retrogrades, Moon phases) and love/chemistry matches. Installable PWA, works offline. |
| [Merchant](apps/merchant/) ([open](https://davecube123.github.io/Apps-Studio/apps/merchant/)) | The art of selling in 30 principles across six books (The Seller, The Opening, The Desire, The Conversation, The Influence, The Code). Each principle is taught through two tales told poetically in plain words (Estée Lauder, Edison and J. P. Morgan, Franklin, Wedgwood, Barnum, Lincoln, the Sogdian merchants and more), with the psychology behind it, ways to practise it and its shadow. A note page for every principle (floating button, format bar above the keyboard), Notebook and Tales tabs with search, backup. Installable PWA, works offline. |
| [Lifeline](apps/lifeline/) ([open](https://davecube123.github.io/Apps-Studio/apps/lifeline/)) | First aid for laypeople, from current international guidelines (ILCOR, AHA and Red Cross, ERC, IFRC, WHO). Emergency screen with a one-tap call button (country-aware numbers, Philippines 911 by default) and big step-by-step cards you tick off; a CPR beat at 110 per minute (hands-only or 30:2 with breath prompts); timers for burn cooling, seizures, wound washing and more; screen kept awake. 51 lessons in five areas (life support, bleeding, medical, injuries, heat/water/bites incl. rabies, snakes and box jellyfish), each with signs, steps, don'ts, when to call, why and 3 practice scenarios; mastery tracking; kit checklist; a note per lesson. Installable PWA, works offline. |
| [Keel](apps/keel/) ([open](https://davecube123.github.io/Apps-Studio/apps/keel/)) | Self-reliance in all its aspects, for equanimity and fullness: 30 principles in six books (The Inner Citadel, The Able Hands, The Free Purse, The Steady Heart, The Open Hand, The Quiet Fullness), each taught through two tales told poetically in plain words (Epictetus, Stockdale, Thoreau, Douglass, Seneca, Frankl, Helen Keller, Montaigne, bayanihan, Muir, Basho, Hokusai, Boethius and more), with the deeper why, four practices and its shadow. A note page per principle, Notebook and Tales tabs with search, backup. Installable PWA, works offline. |
| [Plenty](apps/plenty/) ([open](https://davecube123.github.io/Apps-Studio/apps/plenty/)) | Wealth and abundance, honestly: 30 principles in six books (The Abundant Mind, The Earning, The Keeping, The Growing, The Flowing, True Wealth), each taught through two tales told poetically in plain words (the sugarcane farmers, Ford's five-dollar day, Yunus, Madam C. J. Walker, Gutenberg, the paluwagan, Dickens's father in the Marshalsea, Franklin's 200-year bequest, Newton and the South Sea Bubble, Carnegie, Yap stone money, Croesus and Solon, Midas, Johnny Appleseed and more), with the deeper why, four practices and its shadow. No get-rich promises, no product picks. A note page per principle, Notebook and Tales tabs with search, backup. Installable PWA, works offline. |
| [Attune](apps/attune/) ([open](https://davecube123.github.io/Apps-Studio/apps/attune/)) | Genuine empathy, honestly: 30 principles in six books (The Ground, Listening, Through Other Eyes, Empathy in Action, The Close Ones, The Deep Practice), each taught through two true tales told poetically in plain words (Fred Rogers's ten seconds, the wind telephone of Otsuchi, the Samaritans' first call, Mandela learning Afrikaans, Daryl Davis, the Christmas truce, Le Chambon, Brandt kneeling in Warsaw, Gander, Korczak, Kisa Gotami and more), with the deeper why, four practices and its shadow (empathic distress, bias, manipulation, fixing instead of feeling). A note page per principle, Notebook and Tales tabs with search, backup. Installable PWA, works offline. |
| [Steady](apps/steady/) ([open](https://davecube123.github.io/Apps-Studio/apps/steady/)) | A trading journal built around psychology. Live charts (BTC/USDT, ETH/USDT from Binance public data; EUR/USD daily from the ECB via Frankfurter) with TradingView Lightweight Charts (Apache 2.0, vendored): candlesticks in 1H/4H/1D/1W, 50 and 200 moving averages, a daily-trend badge, levels you draw, and open trades' entry, stop and target lines. Plan a trade: entry, stop, target, a one-line reason, a feeling check (FOMO and revenge block the trade), a five-point checklist, and a 1% risk position-size and reward-to-risk calculator. Rules lock new trades after two losses in a day or a weekly drawdown. Journal with exit reasons and lessons; weekly review (win rate, average R, equity curve, results by emotion, broken stops); a core-holding tracker for scheduled Bitcoin buys. No orders are placed. Installable PWA. |
| [Stanza](apps/stanza/) ([open](https://davecube123.github.io/Apps-Studio/apps/stanza/)) | An anthology of beautiful public-domain poems (72 so far) in 13 themes (grief and remembering, lost love, love, longing, parting, hope, nature, time, the sacred, solitude, joy, Voces en español and Poèmes en français, with original English translations beside the Spanish and French). Texts copied exactly from Wikisource and Project Gutenberg. A poem for today, a calm reader (dusk or paper, three sizes), tap a line to keep it, favourites, a note per poem, read aloud with the phone's voice, search. Poems still in copyright (e.g. Neruda, Loynaz) can be added from your own books and stay on the device, with a guide to their best-loved poems. Installable PWA, works offline. |
| [Bank Studio](apps/bank-studio/) ([open](https://davecube123.github.io/Apps-Studio/apps/bank-studio/)) | A banking-app template for studying mobile UI design, with no logo until you add one: upload an icon and it becomes the in-app logo and the home-screen icon when installed; set the bank name, brand colour and theme; add sample accounts, cards, recipients, updates and transactions. Signed-in home with daily updates, Deposits/Investments/Cards, hidden balances, a raised QR button, send money and pay bills flows with a demo PIN and receipts. Always labelled "Demo"; sample data stays on the device. Installable PWA. |
| [Elsewhere](apps/elsewhere/) ([open](https://davecube123.github.io/Apps-Studio/apps/elsewhere/)) | A wishlist of places that call you. Save from anywhere: on Android, share a photo or link from Instagram, TikTok, Pinterest or the browser straight into the app (Web Share Target), or add a screenshot or photo, or paste one. Each place keeps its photo (stored on the phone in IndexedDB), why it calls you, how strongly (a quiet pull, strong, it aches), place search by OpenStreetMap, tags, boards, a little plan (season, when, getting there, first step) and the source link; "I've been here" turns a dream into a memory. Today's daydream (weighted by pull), a photo wall, a dark map of photo pins, and an atlas of countries. Backup with photos, restore. Installable PWA, works offline. |
| [Weave](apps/weave/) ([open](https://davecube123.github.io/Apps-Studio/apps/weave/)) | A silent weaving game for listening to audiobooks: no sound, no words to read, no clock. A hex loom weaves threads in the colour of each chapter's mood (hands-free, or tile by tile, tap any tile to turn it); "That line!" ties a knot stamped with the chapter and the time into it, as Audible shows it (start mid-book, name chapters, sync any time); at each chapter's end you name its mood; every book becomes a tapestry on your shelf, with its knots to annotate afterwards. Night mode, backup and restore. Installable PWA, works offline. |
| [Psyche](apps/psyche/) ([open](https://davecube123.github.io/Apps-Studio/apps/psyche/)) | An encyclopedia of 100 key findings in psychology in 8 areas (memory, attention, decisions, social influence, motivation, emotion, relationships, self), each with a plain explanation, the key study told as a short story, a "Does it hold up?" rating (holds up, mixed, did not replicate) with what replications found, everyday uses, myth and truth, related entries, the original reference and a quiz question. A to Z with evidence filters, a quiz that repeats what you miss, bookmarks and a note page per entry. Installable PWA, works offline. |
| [Stride](apps/stride/) ([open](https://davecube123.github.io/Apps-Studio/apps/stride/)) | A GPS running tracker (also an Android app that keeps tracking with the screen locked): big live pace or speed (tap to swap), time, distance, average and last split; kilometre or mile splits with voice cues; a workout designer (warm up, fast, easy, cool down, repeat blocks) with step countdowns and spoken cues; auto-pause; keeps the screen awake during a run; live street map that follows you, and the route on a map coloured by speed; history with weekly and monthly totals, per-run splits, speed chart, notes and GPX export; backup and restore. Runs stay on the phone. Installable PWA, works offline. |
| [Arc](apps/arc/) ([open](https://davecube123.github.io/Apps-Studio/apps/arc/)) Compact home: one tight row per goal with its next actions to tick; minimal goal pages; plan files can be imported and re-imported without duplicates. | Goals from a day to a year, run as WOOP with OKR inside: Wish (the objective), Outcomes (measurable key results: a number to reach or yes/no, with tap-to-count progress), the Obstacles inside you (a main one, up to three) and an if–then Plan for each, with Today showing the main plan and letting you tap through the rest. Open any ongoing goal to log high-leverage actions (lead measures, as in 4DX) for now, today, this week or a period you set, and check them off. After-action reviews weekly or monthly and at the end: each starts by checking whether you made last time's change (the goal page shows changes kept), then planned and happened (filled in from your outcomes and actions), what worked and why, what didn't and why, and one change as an if–then; it ends by choosing the next high-leverage action. Every finished goal leaves one lesson that comes back, matched by topic, when you plan similar goals. Quick plans for tonight on one screen, reviewed the next morning. Today shows one focus goal on a progress arc with its if–then and the day's actions; ongoing goals for inspiration and completed ones with their lessons; "Try it again, better" restarts a goal from what you learned. An in-app guide to using the system well. Backup and restore. Installable PWA, works offline. Focus caps from OKR practice: 3 outcomes and 3 obstacles per goal, 3 open actions, 3 ongoing goals per horizon, one quick plan at a time. All wishes on one screen grouped by horizon (year → tonight), with optional “part of” links to a bigger goal. A 30-second Rehearse runs the WOOP as mental contrasting. One home screen lists every goal by period (this week → this year, plus today and tonight), with filter chips for All or one period, with its key results as progress bars or yes/no ticks, a + per period, Edit and + Action on every goal, and actions schedulable now, today, tomorrow, this week, on a day or over a period (“Coming up” lists what's scheduled). Quiet cards (type and hairlines, results as plain numbers or done / not yet), a notebook per goal (time-stamped notes with a title, bullets and numbered lists, optionally tied to an outcome; reviews appear in the same list as a special kind of note), and bigger goals show how many subgoals move them. |
