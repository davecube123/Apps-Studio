# Commonplace ❝

A beautiful reader for your own books that keeps a **commonplace book** of the passages you quote,
in the spirit of Apple Books, Kindle and ReadEra, with Apple-style restraint.

## Reading

- **PDFs show their original pages** (rendered with pdf.js, crisp at any pixel density), in a continuous
  scroll with printed page numbers and a selectable text layer. Dark and sepia themes tint the pages.
- **EPUB and text are laid out as real pages, one under the other** (the default, as in ReadEra's
  vertical mode): each page is one screen tall with a clear line between pages, a paragraph that
  doesn't fit continues on the next page (cut between lines, never through one, hyphens kept), and
  every page shows its number in the chapter. Paragraphs are justified and indented by default
  (Aa → Paragraphs: Indented / Spaced). Each piece of a split paragraph keeps the paragraph's index
  and starting character, so quotes, search, bookmarks and jumps stay exact across page breaks.
- **Pages ↔** turns pages sideways instead: tap the right or left edge, or swipe (the page follows your
  finger); tap the middle to show or hide the controls. **Scroll** is a continuous column.
- Newsreader serif (bundled, OFL) or sans; size, line spacing, margins, alignment; light / sepia / dark.
- Footer: chapter, page, a page scrubber, and "minutes left in chapter" (or pages left in a PDF);
  a faint page number stays when the controls are hidden. Arrow keys and Space turn pages on a keyboard.

## Finding your way

- **Built-in dictionary:** select a word and tap **Look up** for a card over the page, with modern senses, examples and synonyms
  from Princeton's **WordNet 3.1** and the classic definitions, with their quotations, from **Webster's Unabridged (1913)**.
  It finds the root of inflected and irregular forms (elephants → elephant, went → go, struck → see also strike),
  tapping a synonym looks it up, and **Save word** keeps it with its sentence under #words. The dictionary loads one
  letter at a time and stays on the phone; the whole dictionary (about 17 MB) then downloads on its own in the background on Wi-Fi, never on mobile data or Data Saver; Settings → Dictionary shows progress and can start it by hand.
  "Look up online" opens Wiktionary for names and foreign words.
- **The book's own table of contents:** EPUB 3 nav or EPUB 2 NCX, with parts, chapters and sections
  nested and linked mid-chapter; PDF bookmarks (outline). Each entry shows its page. The contents collapse:
  entries with sections inside have a chevron, the path to where you are reading opens by itself (the
  current section is judged from the middle of the screen), and Expand all / Collapse all sits on top.
  The panel drops down from the top of the screen and its list starts at the beginning of the book.
- **Go to page** and the **scrubber**.
- **Search in the book**, with highlighted snippets; a result opens with the match highlighted.
- **Bookmarks** (the ribbon), listed next to Contents and this book's Quotes.
- **Collections:** group books any way you like (Philosophy, Poetry, a project, a reading year). Chips under the Library search show All books, each collection with its count, and ＋ New collection; a collection view has Add books, Rename and Delete (books stay in the library). A book can be in several collections (press and hold → Collections, where you can also make a new one). Quotes filter by collection too, and backups carry collections and reconnect them on restore.
- **Library:** three columns of identical book tiles (any cover shape fits; landscape covers shown whole), most recently opened at the top left, with a search box for titles and authors.
- **Reading now and the Shelf:** only a few books are in front of you. Reading now holds 3 by default (1–5 in
  Settings); every other book waits on the folded Shelf, and new books go there. A slot opens only when you finish
  a book (or mark it finished) or deliberately set one aside. The book you make **Up next** moves in by itself
  when a slot frees. Adding stays free; choosing stays small. A line shows this week's minutes a day against
  your usual, and an optional setting opens the app straight on your current book.
- **Reading time:** every book shows the time left to finish it, and the Library shows the total for Reading now
  and Up next (with the whole library in the detail sheet), how long that takes at your minutes a day, and the date you'd be done. Tap it for each book, shortest
  first, with dates if you read them in that order, and pick a daily plan (your real average, or 15–90 minutes).
  Your pace is learned from your own reading: only active time counts, and pauses or jumps don't. Until 10 minutes are recorded it uses
  238 words a minute, the typical adult silent-reading pace (Brysbaert, 2019).

## Quoting

Select any passage, even across paragraphs (or on a PDF page), and tap **Quote**; choose a colour,
add tags and a note. **Copy** and **Look up** (Wiktionary) sit beside it. Quotes stay highlighted in
the book; tap one to see or edit its note. The **Quotes** tab gathers them across all books, with
search, book and tag filters, newest or in-book order, and Markdown export. Tap a quote and the book
opens exactly there, the passage pulsing on screen.

## Pages and anchors

PDFs keep their printed page numbers, and a PDF quote stores the exact highlighted region of its page.
EPUB and text books get **stable pages** of 1,600 characters: page numbers never move with font size or
device, and the footer shows "Pages 12–13" when a screen spans two. Reflowable quotes are anchored by
chapter, paragraph and character offsets.

## Robustness

- The app never zooms out (`minimum-scale=1`) and nothing can overflow sideways; PDF pages size
  themselves to the screen, so rotating keeps everything at full size and returns to the same page.
- PDF canvases are capped at about 4 million pixels and at most 10 pages stay drawn, to keep memory
  low on phones; a page still being drawn is cancelled before it is redrawn.
- Pages are measured only after the book font (all four faces) has loaded, and line boxes include
  their leading, so no line spills at a page edge.
- The phone's Back button closes an open panel first; your place is saved when the app goes to the
  background; the status bar takes the reading theme's colour; DRM-protected EPUBs say so.

## Formats

EPUB (DRM-free), Kindle MOBI, AZW3 and PalmDOC/PRC (DRM-free), PDF with selectable text, TXT and Markdown. MOBI books are read by a built-in parser (PalmDOC and Huffman/CDIC compression, EXTH title, author and cover, page breaks as chapters, filepos links as contents; AZW3/KF8 via its main HTML flow). Not supported: books bought from the Kindle store (DRM, Topaz or KFX), DRM-protected EPUBs, scanned PDFs without a text layer.

## Data

Everything is in IndexedDB on the device, including each book's original file (so PDFs can show their
pages). Books added before version 2 can be re-imported from the Library (press and hold a book →
*Re-import the file*), which keeps their quotes, bookmarks and place. Settings → *Back up* exports
quotes, notes and bookmarks as JSON; restore it after adding the books on a new device, and they
reconnect by title. JSZip and pdf.js load from cdnjs the first time and are then cached offline.
When files change, bump `VERSION` in `sw.js` and `APP_VERSION` in `index.html`.
