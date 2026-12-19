# SwordDock Bible

![SwordDock Bible](assets/brand/release-card.png)

Read the World English Bible offline in Obsidian. Study a verse with its Berean Hebrew, Aramaic or Greek companion, then insert the passage and your notes into ordinary Markdown.

![SwordDock Study Desk with John 3:16 selected between the navigation dock and the Study Inspector](docs/screenshots/study-desk.png)

[Follow the illustrated tutorial for reading, studying, annotating and managing an offline library](docs/reading-guide.md).

## Start reading

Open the command palette and run **SwordDock Bible: Open Bible Reader**. Use Quick Jump to open a passage such as **John 3:16**. Select **Interlinear** and complete [offline study setup](docs/reading-guide.md#set-up-offline-study) if prompted. You’ll see the original words, transliterations, Berean English glosses and Strong’s entries. Word order and numbering follow the source. The companion explicitly identifies the 17 verses for which the source supplies no words.

![Quick Jump previewing John 3:16–18 in the World English Bible, with Open passage below the text](docs/screenshots/quick-jump.png)

**Open Bible Study Desk** opens the Reader and Inspector together. Search by phrase or individual words, compare available editions, bookmark and highlight verse ranges, and follow commentary references. The library includes the 66-book WEB, Berean interlinear, Strong’s dictionaries, OpenBible cross-references and Matthew Henry’s Commentary.

## Installation and upgrades

**Community plugins.** Install and enable SwordDock Bible. All 66 books of the World English Bible, search, annotations, both Strong’s dictionaries and local SQLite import work immediately offline. Open **Module Library → My library → Set up offline study** to save the Berean interlinear, Matthew Henry’s Commentary and OpenBible cross-references in the vault. Choose **Download study pack** for a one-time 28.5 MB transfer from GitHub, or **Choose ZIP** to import `SwordDock-study.zip` from the matching release. After setup all five resources work offline. [Illustrated setup](docs/reading-guide.md#set-up-offline-study)

**Fully offline installation.** Take the complete `SwordDock-Bible-<version>-offline.zip` to the device. With Obsidian closed, extract its contents directly into `<vault>/.obsidian/plugins/versedock/`. Reopen Obsidian and enable SwordDock Bible. All five resources are ready on first launch. Keep the transfer ZIPs outside the synced vault. Each file installed from the package fits the [Sync Standard file limit](https://help.obsidian.md/sync/plans). Separately imported third-party modules may exceed that limit.

**Upgrades.** Keep the existing plugin folder, `data.json`, study notes and installed modules. When upgrading the 0.1.19 Community build, set up the three study resources once before going offline. An extracted offline library is recognized automatically. On a second device, check **My library** and repeat setup if the files are missing. [GitHub releases](https://github.com/dernestbank/versedock-obsidian/releases)

![SwordDock Bible 0.1.12 enabled in Obsidian’s Community plugins settings](docs/screenshots/enable-plugin.png)

## Editions and source rights

The worldwide stable distribution omits the full King James Version. WEB is the default Scripture text. Existing, separately installed tagged KJV files from a previous installation remain usable, including tagged word study and the labelled Berean companion. Source-specific verse numbering is preserved. UK rights in the Authorized Version are vested in the Crown. Obtain any permission needed for local use or redistribution. [CrossWire’s source notice](https://crosswire.org/sword/modules/ModInfo.jsp?modName=KJV) · [Cambridge permissions](https://www.cambridge.org/sites/default/files/media/documents/Bibles%20Request%20Form%20-%20Permissions.pdf)

## Strong’s numbers in the Reader

Choose **Interlinear** to study a verse with the Berean companion in any Bible. For numbers beside the English words, open **KJV with Strong’s Numbers** and select **Strong’s**. If your edition says **KJVLite**, expand **Instant Details +** and choose **Review tagged KJV** or **Open tagged KJV**. [Illustrated walkthrough](docs/reading-guide.md#use-inline-strongs-numbers)

![Isaiah 60:1 with Strong’s numbers beside tagged KJV words and Arise pinned in Instant Details](docs/screenshots/strongs-isaiah.png)

## Mark verses and phrases

Select a verse number, Shift-click to extend a verse range, or select the exact words you want to mark. Choose the **highlighter** in the Reader toolbar. Pick **Marker**, **Underline**, or **Wavy underline**, then choose a color and opacity. On a touch screen, press and hold a word, adjust the selection handles, then tap the highlighter. In a commentary, dictionary or book, select the words and choose **Copy selection** or **Highlight selection**. [Illustrated annotation tutorial](docs/annotations.md)

## Additional resources

In **Module Library**, choose a publisher resource or **Import local file**. Compatible SQLite and gzip inputs include Bibles, commentaries, dictionaries, books, devotionals and graphics. Review the source, samples and size before installation. The original file is preserved. Rich entries retain supported formatting, source links and original content. Library management includes updates, version selection, repair and reversible removal.

![My library tab with the installed World English Bible, Strong’s dictionaries and the Import local file button](docs/screenshots/module-library.png)

Open **Module Library → Discover → Discover modules** to search the MySword and third-party catalogues. Filter by publisher, resource type or language, select titles, then review and install them together. The wizard contacts the listed publishers when opened and caches their catalogues for 24 hours. **Publisher sources** shows when each collection last refreshed.

![Discovery wizard filtered to books with two titles selected for review](docs/screenshots/discover-modules.png)

Downloads go directly from the publisher into the current vault. SwordDock validates the module database and records its source and SHA-256 fingerprint. The six original MySword resources retain their pinned checksums and desktop resume support. On mobile, cancelling prevents activation while Obsidian may finish the network request. Compressed modules on iPadOS require 16.4 or newer. [Module installation walkthrough](docs/reading-guide.md#install-publisher-modules)

Reading, search, and SQLite import run on your device. The plugin keeps settings and installed resources in your vault. It has no telemetry, accounts or cloud service. Obsidian and the user’s configured sync or backup tools may copy vault files independently.

## Local development

Requirements: Node.js 22+, Python 3, and desktop Obsidian.

```bash
git clone https://github.com/dernestbank/versedock-obsidian.git
cd versedock-obsidian
npm ci
npm run check
npm run deploy:test
npm run package:community
npm run package:preview
npm run smoke:preview
```

A release needs the three files in `dist/community/` and `dist/SwordDock-study.zip` from the same build. Keep that exact pack filename so **Download study pack** can find it under the matching GitHub tag. Also attach the full offline ZIP from `npm run package:preview`. The build checks every resource and enforces the installed file budget.

Open `test-vault` as a separate vault in Obsidian and enable the development plugin. The committed `library/webp` contains validated public-domain data, so an additional data download is not necessary just to build. To regenerate the source precisely, download `https://ebible.org/Scriptures/engwebp_vpl.zip` to `.research/engwebp_vpl.zip` and run `npm run library:build`.

The published 0.1.11 tag retains the historical KJV compatibility fixtures. The current checkout and release archives omit those files. CI retrieves the pinned historical fixture for migration tests. Local tests run the corpus-specific cases when that fixture is present.

## Credits and support

SwordDock Bible is an independent QuantGist project. Obsidian, MySword and CrossWire are independent projects. Each bundled resource retains its own attribution and licence. This source-code license does not override separate rights/provenance for included Bible content; see library/webp/SOURCE-LICENSE.md. [WEB](library/webp/SOURCE-LICENSE.md) · [Berean](library/interlinear/SOURCE-LICENSE.md) · [Strong’s](library/strongs/SOURCE-LICENSE.md) · [Cross-references](library/crossrefs/SOURCE-LICENSE.md) · [Commentary](library/mhc/SOURCE-LICENSE.md)

[Code licence](LICENSE) · [Artwork and usage](assets/brand/README.md) · [Changelog](CHANGELOG.md) · [Report an issue](https://github.com/dernestbank/versedock-obsidian/issues)
