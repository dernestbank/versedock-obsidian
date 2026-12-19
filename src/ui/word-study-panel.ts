import type { LexiconEntry } from "../core/lexicon";
import { strongsAnnotations } from "./resource-annotations";
import type { SwordDockController } from "../controller";
import { refLabel } from "../core/references";
import { textButton } from "./components";
import { describeMorphology, MORPHOLOGY_SOURCE } from "../core/morphology";
import type { WordSelection } from "../core/word-study";
import { renderStudyAccess } from "./word-study-access";
import { renderWordOccurrences } from "./word-occurrences";

function renderHeadword(parent: HTMLElement, key: string, entry: LexiconEntry | null): void {
  const head = parent.createDiv({ cls: "vd-lexical-head" });
  const title = head.createEl("h4");
  if (entry?.lemma) title.createEl("bdi", { cls: "vd-lexical-form", text: entry.lemma });
  title.createSpan({ text: key });
  if (!entry) return;
  for (const [label, value] of [["Transliteration", entry.transliteration], ["Pronunciation", entry.pronunciation], ["Part of speech", entry.partOfSpeech]]) {
    if (!value) continue;
    const field = head.createDiv();
    field.createSpan({ cls: "vd-subtle", text: label });
    field.createEl("strong", { text: value, attr: { dir: "auto" } });
  }
}

/** Uses source tags only. All source content is rendered as inert text. */
export function renderWordStudy(parent: HTMLElement, plugin: SwordDockController, compact = false,
  selected: WordSelection | null = plugin.selectedWord,
  actions: { openFull?: (word: WordSelection) => void; onNavigate?: () => void } = {}): () => void {
  const searches = new Set<() => void>();
  parent.addClass("vd-word-study");
  if (!selected) {
    renderStudyAccess(parent, plugin);
    return () => {};
  }
  const { token, ref, bible } = selected;
  const label = bible.metadata?.abbreviation ?? bible.edition;
  const identity = parent.createDiv({ cls: "vd-word-identity" });
  identity.createEl("strong", { text: token.text });
  identity.createSpan({ cls: "vd-subtle", text: refLabel(ref) + " · " + label });
  if (token.lemmas?.length) identity.createSpan({ cls: "vd-word-form", text: token.lemmas.join(" · ") });
  if (token.morphology?.length) {
    const morphology = parent.createDiv({ cls: "vd-word-morphology" });
    for (const code of token.morphology) {
      morphology.createEl("code", { text: code });
      morphology.createEl("p", { text: describeMorphology(code) ?? "No readable expansion is available for this source code." });
    }
    morphology.createEl("a", { text: "Robinson code guide", attr: { href: MORPHOLOGY_SOURCE, target: "_blank", rel: "noreferrer" } });
  }
  const entries = parent.createDiv({ cls: "vd-word-entries", attr: { "aria-busy": "true" } });
  entries.setText("Loading offline dictionary…");
  void (async () => {
    try {
      const definitions = await Promise.all((token.strongs ?? []).map(async key => ({ key, entry: await plugin.lexicon.lookup(key) })));
      if (!entries.isConnected) return;
      entries.empty();
      for (const { key, entry } of definitions) {
        const section = entries.createEl("section", { cls: "vd-word-definition" });
        renderHeadword(section, key, entry);
        const definition = section.createEl("p", { text: entry?.text ?? "This identifier has no entry in the bundled dictionary. The source tag is preserved." });
        if (entry) strongsAnnotations(definition, plugin, key);
        if (!compact) {
          const results = section.createDiv();
          const find = textButton(section, "Find " + key + " occurrences in " + label, () => {
            find.disabled = true;
            searches.add(renderWordOccurrences(results, plugin, bible, key, actions.onNavigate));
          });
        }
      }
      entries.createEl("p", { cls: "vd-word-credit vd-subtle", text: "Strong’s dictionaries · CrossWire Greek 2.0 / Hebrew 1.2 · Hebrew headwords via Open Scriptures" });
      if (compact) textButton(entries, "Open full word study", () => {
        if (actions.openFull) actions.openFull(selected); else void plugin.openInspector("lexicon");
      });
    } catch (error) {
      if (entries.isConnected) entries.setText(error instanceof Error ? error.message : "Dictionary unavailable.");
    } finally { entries.setAttribute("aria-busy", "false"); }
  })();
  return () => { for (const cancel of searches) cancel(); searches.clear(); };
}
