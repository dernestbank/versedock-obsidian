import type { SwordDockController } from "../controller";
import { textButton } from "./components";
import { DiscoveryWizard } from "./discovery-wizard";

/** Comparison can open the same source in its own pane without changing the Reader. */
export function taggedKjvAction(parent: HTMLElement, plugin: SwordDockController, openPane?: (id: string) => void): void {
  const installed = plugin.modules.installed.some(m => m.id === "mysword-kjv") ? "mysword-kjv"
    : plugin.kjv.hasStrongs ? "kjv" : null;
  const open = openPane ?? ((id: string) => {
    void plugin.setBibleEdition(id, "inline-strongs").then(() => {
      if (plugin.settings.bibleEdition === id) return plugin.openReader();
    });
  });
  if (installed) textButton(parent, "Open tagged KJV", () => open(installed));
  else textButton(parent, "Review tagged KJV", () => DiscoveryWizard.reviewTaggedKjv(plugin, open));
}

export function renderStudyAccess(parent: HTMLElement, plugin: SwordDockController): void {
  const bible = plugin.readerBible;
  const label = bible.metadata?.abbreviation ?? bible.edition;
  parent.createEl("p", { cls: "vd-subtle", text: bible.hasStrongs
    ? "Select a tagged word in " + label + " to see its definition. Select a Strong’s number to open the full entry."
    : label + " has no Strong’s word tags. Use the Berean interlinear for this verse or open a tagged edition for inline numbers." });
  const actions = parent.createDiv({ cls: "vd-action-row" });
  if (bible.hasStrongs) {
    if (plugin.settings.kjvDisplayMode !== "word-study" || !plugin.settings.kjvInlineStrongs)
      textButton(actions, "Show Strong’s numbers", () => { void plugin.setKjvInlineStrongs(true).then(() => plugin.openReader()); });
  } else taggedKjvAction(actions, plugin);
  textButton(actions, "Open interlinear", () => {
    void plugin.setKjvDisplayMode("interlinear").then(() => plugin.openReader());
  });
}
