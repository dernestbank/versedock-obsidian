# Installed Bible, commentary and dictionary resources

Date: 2026-11-18. Status: implemented in the current candidate; native acceptance pending.

The full-completion goal extends the existing pinned installer to three additional
physical SQLite schemas. `normalizeModuleContent` dispatches to the study inspector
or Book-container converter. Both use the same reviewed download fingerprints,
bounded decompression and verified immutable-generation promotion. The catalogue
pins compressed and transport-decompressed representations independently.

Prepared study packages retain publisher metadata, exact source records and
coordinates alongside a plain reading projection. Imported Bibles implement the
same `BibleResource` contract as bundled editions. Reader, search, insertion,
source details and full Comparison use the selected resource; no installed ID
falls through to WEB content in the resource dock. Source numbering and incomplete
coverage remain explicit. A requested verse range with an internal gap fails.

Bible rendering interprets known source formatting and postfix lexical markers.
Added-word and red-letter switches are independent, including overlapping source
markers. Balanced notes and headings are excluded from Scripture text. An ambiguous
annotation now preserves the entire verse as source text. Unsupported markers remain visible. The source KJV
contains 175 unsupported marker diagnostics plus three overlapping-style pairs;
the full corpus is checked rather than assuming well-nested XML. Publisher regex
rules and CSS are retained as inert metadata and never evaluated.

The imported source keeps its own identity. The Reader and Comparison use
decoded word tags to determine study support. KJVLite and KJV can share a
publisher title even though only KJV has lexical markers. A selected word carries
its Bible through dictionary and occurrence lookups. The separate Berean
companion follows the passage reference and keeps its own glosses. Source notices and actual book coverage replace any
hard-coded public-domain/66-book claims on imported Reader surfaces.

Installed commentary matches every overlapping source range and retains book and
chapter introductions, with bounded pages. Dictionaries use bounded headword
pages and retain per-module query/entry state independently of Bible navigation.
Each panel shows the installed source, with exact original entry text available
in an inert disclosure. Rich formatting and internal links remain subsequent work.

`scripts/verify-study-installation.mjs` installs the actual pinned research SQLite
fixtures into a temporary filesystem, verifies content integrity, checks source
passage/headword access and discovers/reopens all three with network access
disabled. Counts: KJV 31,102, JFB 21,114, Easton 3,965. The source fixtures and
temporary stores are excluded from the distributable package. This proves the
core transaction and reopening path; it does not replace a native download,
switching, keyboard or visual check.

The current normalized packages measure 16,208,746 / 30,587,899 / 6,530,300 bytes,
respectively. Browser/native performance, general local-file imports, repair and
interrupted-stage management remain tracked in the full completion ledger.
