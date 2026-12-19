# Reading and studying with SwordDock Bible

Start with John 3 in the bundled World English Bible (WEB). The optional Strong’s exercise uses Isaiah 60 in a separately installed KJV. The screenshots and animations come from a disposable Obsidian vault. Open Obsidian’s command palette and search for the **SwordDock Bible** command named in each exercise.

| Familiar task | Follow the walkthrough |
| --- | --- |
| Set up SwordDock in a vault | [Install and enable](#install-and-enable), [Set up offline study](#set-up-offline-study) |
| Read a passage and navigate the Bible | [Find a passage](#find-a-passage), [Set up the Reader](#set-up-the-reader) |
| Study Scripture with commentary, cross-references and dictionaries | [Use the Inspector](#use-the-inspector), [Study a word](#study-a-word) |
| Open Strong’s numbers beside KJV words | [Use inline Strong’s numbers](#use-inline-strongs-numbers) |
| Compare editions side by side | [Compare Bible editions](#compare-bible-editions) |
| Search for Scripture | [Search the text](#search-the-text) |
| Save a passage or take a study note | [Bookmark and revisit a passage](#bookmark-and-revisit-a-passage), [Insert a passage into a note](#insert-a-passage-into-a-note) |
| Mark exact words and whole verses | [Annotation tutorial](annotations.md) |
| Build and maintain an offline library | [Find your offline resources](#find-your-offline-resources), [Install publisher modules](#install-publisher-modules), [Import a local file](#import-a-local-file), [Manage resources and storage](#manage-resources-and-storage) |

## Install and enable

In Obsidian, open **Settings → Community plugins → Browse**, find **SwordDock Bible**, then choose **Install** and **Enable**. To update an existing installation, use **Check for updates** in **Community plugins**. The Reader opens with the bundled WEB and works offline. See the README for manual installation and keeping existing vault data during upgrades.

![Community plugins with SwordDock Bible installed and ready to enable](screenshots/enable-plugin.png)

## Set up offline study

The Community install opens the World English Bible immediately. The two Strong’s dictionaries and local import also work offline. To add the interlinear, commentary and cross-references, follow these steps once per vault. If **My library** already lists all five resources as installed, go straight to the passage.

1. Open **Module Library → My library → Set up offline study**. You can also choose **Interlinear** in the Reader and start setup beneath the verse.
2. Choose **Download study pack** to fetch 28.5 MB from the project’s GitHub release. For a device without a connection, copy the matching `SwordDock-study.zip` from another device and select **Choose ZIP**. Keep the ZIP outside the synced vault.
3. Wait for the confirmation that all three resources are ready. Open John 3:16 in **Interlinear**, then open the Inspector to check commentary and related passages. Reopen Obsidian offline to continue studying.

![The offline setup dialog offers a download or a local study ZIP](screenshots/offline-study.png)

![From My library through study setup to the Greek interlinear under John 3:16](screenshots/offline-setup.gif)

If a transfer stops, retry setup. SwordDock verifies the pack and reuses matching data. To replace damaged data, choose **Repair offline study** in My library and supply the matching pack again. The command palette also offers **Set up offline study**. If another device has copied the data into your vault, choose **Recheck bundled resources**.

Upgrading the 0.1.19 Community build replaces the large file that contained the study library. Complete this step before travelling. For a completely offline first launch, extract the full `SwordDock-Bible-<version>-offline.zip` into the plugin folder as described in the [installation guide](../README.md#installation-and-upgrades). That archive already contains the library.

## Find a passage

Run **Open Bible Reader**, then **Quick Jump to Scripture reference**. Enter `John 3:16-18`. Check the range and edition in the preview, then choose **Open passage**.

![Quick Jump showing verses 16 through 18 and the WEB offline badge](screenshots/quick-jump.png)

Click or tap the verse number **16** to select it. The action bar beside the verse lets you copy it, open a study note, or bookmark it. To select a range, click the first verse number and Shift-click the last one. With keyboard focus on a verse, press Enter to select it. Use Shift+Enter to extend the selection.

![Reader with John 3:16 highlighted and its verse actions visible](screenshots/reader.png)

## Set up the Reader

Open the Reader’s **Appearance** control to switch between **Classic**, **Compact study** and **Focus**. Adjust typeface, text size, line spacing and reading width. The book and chapter buttons open pickers. The arrows beside them move to the previous or next chapter. The Reader’s back and forward arrows retrace your passage navigation. Where the controls are condensed, use the Reader’s **More actions** or **Quick Jump**.

## Use the Inspector

Run **Open Bible Study Desk** to read alongside commentary and cross-references. The Inspector tabs stay in a single row. Swipe across them on a touch screen, use a trackpad or the horizontal scrollbar, or focus the active tab and use Left, Right, Home or End. The selected tab stays visible when you switch. Use **Commentary source** to choose Matthew Henry or an installed commentary. **Find commentaries** opens the download wizard. **Read more** shows the selected source’s full entry in the same Inspector. In **Lexicon**, enter a Strong’s identifier such as **G25** or **H430** to read its offline definition. The Inspector on the right follows the selected passage. Click **Follow** to pin the Inspector to that verse while you read elsewhere. Click **Pinned** to resume following.

![Study Desk with the Reader in the center and the Inspector showing commentary and related verses for John 3:16](screenshots/study-desk.png)

Open **References** to follow a cross-reference, or open **Notes** to find the primary passage note and related Markdown files. **Resource Info** shows information about the selected Bible. **Bookmarks**, **Highlights** and **History** take you back to saved passages and recent reading.

![Switching from Study to Lexicon and History in the narrow Inspector](screenshots/inspector-tabs.gif)

## Study a word

With John 3:16 selected, choose **Interlinear** above the passage. Each card shows one source word. Use **Word order** to switch between **Original** and **Berean English**. Open **Display** to choose whether the cards show transliterations, glosses, Strong’s numbers or grammar.

![Berean interlinear companion for John 3:16 with the word-order selector and Greek word cards](screenshots/interlinear.png)

Select **ἠγάπησεν** (“loved”). Its detail panel identifies the verb form and opens the bundled Strong’s entry. The English gloss on a card comes from the Berean companion. The verse in the Reader uses the selected Bible edition.

![Detail for ἠγάπησεν showing the gloss “loved,” its Greek verb form and the Strong’s dictionary definition](screenshots/word-detail.png)

For colored highlights, underlines and notes on selected words, see the [annotation guide](annotations.md).

## Use inline Strong’s numbers

Open **Isaiah 60:1**. The edition button shows which Bible is open. Choose **Interlinear** to see Hebrew cards beneath the verse in any edition, including **KJVLite**. On a narrow screen, scroll inside the companion to see the definition after selecting a card.

![KJVLite with the Berean Hebrew cards for Isaiah 60:1 below the passage](screenshots/kjvlite-interlinear.png)

**KJVLite** and **WEB** have no Strong’s word tags. The Strong’s dictionaries are already installed. To see a number next to each tagged word, use the separate **KJV with Strong’s Numbers** edition.

1. In **Reading**, click **Strong’s** or expand **Instant Details +** at the bottom. If the tagged KJV is already installed, choose **Open tagged KJV**.
2. Otherwise, select **Review tagged KJV**. Review the MySword publisher and download size. Choose **Install selected** to download it to this vault, then **Open tagged KJV**. Your verse stays selected. You can switch back to KJVLite at any time. Marks stay with the edition where you made them.
3. In a tagged edition, **Strong’s** toggles the numbers. Turning it on opens **Word study**. Hover over **Arise** to preview it. Click or tap the word to pin its definition in **Instant Details**. Use **Unpin word** to resume previews.
4. Choose **H6965** beside **Arise**. The popup shows the Hebrew headword, transliteration, pronunciation and full Strong’s entry. Select definition text to copy or highlight it. Closing the popup keeps your pinned word.

![The Reader displays inline numbers, pins Arise and opens the H6965 dictionary entry](screenshots/inline-strongs.gif)

In **Instant Details**, **Word** gives a short preview. **Lexicon** shows full definitions for all numbers attached to a word. **Occurrences** counts matching verses in that edition, once per verse. Select a result to open it. Use the left and right arrow keys to move between words and numbers, then Enter to open one.

Try **John 3:16** and choose **G25** beside **loved** for the Greek entry. The Reader uses the Bible’s own tags. The **Display** options inside **Interlinear** affect only the companion cards.

![G25 pinned in a narrow Reader showing John 3:16](screenshots/greek-instant-details.png)

## Compare Bible editions

With a second Bible installed, open **Parallel** in the Inspector for a side-by-side passage check. Run **Open Bible Comparison** for independent chapter panes with left and right edition selectors. Pick an installed edition in each selector. To follow the same passage from the Reader, open **Study links** in both views and assign them the same group in **Follow** mode. Use **Pinned** for a reference that stays in place while you read elsewhere.

![Bible Comparison showing WEB beside a local two-verse sample, with differing source numbers and retained markup visible](screenshots/comparison.png)

## Search the text

If you remember the words but not the reference, run **Search installed Bible**. To find the phrase *eternal life* in John, open John in the Reader first. In Search, choose **Current book · John** and **Exact phrase**, type `eternal life`, and choose **Search**. Select a result’s verse reference to open it in the Reader.

![Offline WEB search for “eternal life” scoped to John, with the phrase highlighted in matching verses](screenshots/search.png)

Try **All words** or **Any words** when you remember several words in a different order. Use the scope picker to restrict a search to the current chapter, a book, or a testament where available in that edition.

## Bookmark and revisit a passage

Select verse **16** and use **Toggle bookmark verse** in the verse’s action bar. Open the Bible navigation dock and choose **Bookmarks** to return to it. **History** shows recent passages. **Highlights** lists whole-verse highlights and exact phrase marks, including editable notes. Follow the [annotation tutorial](annotations.md) for marking with a mouse or the standard text-selection handles on a touch screen.

![Navigation dock with Bookmarks, Highlights and History beside the Reader](screenshots/navigation.png)

## Insert a passage into a note

Open a Markdown note and place the cursor where you want the verse. Run **Quick Verse Insert into Markdown** and enter `John 3:16`. Choose **Insert callout** for the result shown below. **Insert quote** and **Insert reference link** are available in the same preview.

![Quick Verse Insert showing John 3:16 and the callout, quote and reference-link actions](screenshots/insert-passage.png)

Switch the note to Reading view to see the inserted callout.

![Rendered Markdown callout containing John 3:16 from the World English Bible](screenshots/inserted-callout.png)

Use the notebook button next to a selected verse or range to open its linked study note. New study notes are Markdown files in the chosen vault folder. The Inspector’s **Notes** tab finds related files through Scripture frontmatter or backlinks to the primary passage note. Open **SwordDock settings** in the navigation dock to choose the folder used for new study notes.

## Find your offline resources

Run **Open Module Library** and select **My library**. The Community installation starts with WEB and Strong’s dictionaries. The [offline study pack](#set-up-offline-study) or the complete offline installation adds the Berean companion, cross-references and Matthew Henry’s Commentary. **Read WEB** opens the Reader. **Import local file** lets you preview a compatible module before installing it.

![My library showing the World English Bible, Strong’s dictionaries, installed-resource count and import control](screenshots/module-library.png)


Run **Open Resources dock** to use an installed book, devotional, dictionary, commentary or map beside the Reader. Choose a resource type and title. A commentary follows the selected passage, a dictionary offers headword lookup, a book offers its table of contents, and a devotional offers dated readings. Open a map or illustration from Graphics to inspect it. Select text and use **Copy selection** or **Highlight selection** in entries that support text annotations.

## Install publisher modules

Open **Module Library → Discover → Discover modules**. Search by title or author. Use the publisher, resource type and language filters to narrow the list. Selections stay checked as you move between publishers.

![Publisher catalogue filtered to MySword books with a selection ready to review](screenshots/discover-modules.png)

Choose **Review selected** to see the publisher, filename and estimated size for each download. Some publishers omit file sizes. Choose **Install selected**. For a ZIP containing several compatible modules, select the individual files you want. Keep the wizard open while it works. Each download has its own status and Cancel or Retry control.

![Review of one Doctor Dave book and one MySword book before installation](screenshots/review-downloads.png)

**Open** takes you to the installed title. After a restart, find it under **Module Library → My library**. Installed resources, source notices and fingerprints stay in the current vault. Moving to another device requires transferring the vault’s SwordDock resource files or installing the same modules there.

Open **Publisher sources** to refresh a collection listing or load another page where available. A failed refresh leaves the last successful catalogue available for browsing. Obsidian 1.8.7 and later keeps these listings across restarts. On 1.8.0–1.8.6 they remain available while the vault is open. Turn on **Show unavailable** to see entries that require a publisher account or lack a supported public download. Installation accepts unencrypted MySword SQLite databases and compatible gzip or ZIP files up to 64 MiB, including the expanded content.


![Selecting Bridgeway Bible Commentary, reviewing the source and finishing the install](screenshots/publisher-install.gif)

### If a download stops

Read the status under the title. For an interrupted download, keep the wizard open and choose **Retry**. Refresh the publisher listing if its file moved. An entry that requires a publisher account can be downloaded from the publisher with your own access and imported as a local file if compatible. Encrypted files and files above the size limit require a compatible edition. A Bible with malformed note or heading markers can still open. Affected verses retain all their source text, and **Source notes and markup** exposes the original verse.

## Import a local file

In **Module Library**, choose **Import local file**, select a resource type and choose the file. Review the title, sample entries, source metadata and notices before selecting **Install in this vault**. **Advanced Bible inspection** shows MySword Bible structure and markup. After installing, open the Bible from the Reader’s edition selector or the study module through **My library**. The original publisher numbering and source stay with the installed module.

![Local module import preview showing the file, detected Bible type and vault destination](screenshots/local-import.png)

## Manage resources and storage

Open **Module Library → My library → Manage storage** to review the resources stored in your vault. The plugin settings also have a **Manage storage** button. Use **Manage additional resources** to review installed versions, check provenance or remove a generation you have finished using. In **Review all resource storage**, review the category and file count before clearing anything. If a bundled file is missing, use **Recheck bundled resources** or reinstall the matching release files into the same plugin folder.

![Storage review showing the bundled resources, size and availability](screenshots/storage.png)
