import { Modal, Notice } from "obsidian";
import type { SwordDockController } from "../controller";
import { annotationReference, MARK_COLORS, MARK_STYLES, type ReaderAnnotation } from "../core/annotations";
import { refLabel } from "../core/references";
import { textButton } from "./components";
import { applyMarkAppearance, markOpacity } from "./reader-annotation-text";

export class AnnotationModal extends Modal {
  constructor(private readonly plugin: SwordDockController, private readonly mark: ReaderAnnotation,
    private readonly existing = false, private readonly afterSave?: () => void) { super(plugin.app); }

  onOpen(): void {
    const root = this.contentEl;
    root.addClass("versedock", "vd-annotation-editor");
    root.createEl("h2", {text: this.existing ? "Edit annotation" : this.mark.resource ? "Mark resource text" : "Mark Scripture"});
    root.createEl("strong", {text: this.mark.resource?.label ?? refLabel(annotationReference(this.mark))});
    const preview = root.createEl("blockquote").createEl("mark", {text: this.mark.parts.map(part => part.quote).join(" ")});
    const controls = root.createDiv({cls: "vd-annotation-controls"});
    const color = controls.createEl("label", {text: "Color "}).createEl("select", {attr: {"aria-label": "Color"}});
    for (const value of MARK_COLORS) color.createEl("option", {value, text: value[0].toUpperCase() + value.slice(1)});
    color.createEl("option", {value: "custom", text: "Custom color"});
    color.value = this.mark.customColor ? "custom" : this.mark.color;
    const custom = controls.createEl("label", {text: "Custom color "});
    const picker = custom.createEl("input", {attr: {type: "color", "aria-label": "Custom color"}});
    picker.value = this.mark.customColor ?? "#518ed3";
    const style = controls.createEl("label", {text: "Mark style "}).createEl("select", {attr: {"aria-label": "Mark style"}});
    for (const [value, name] of Object.entries(MARK_STYLES)) style.createEl("option", {value, text: name});
    style.value = this.mark.style;
    const opacityLabel = controls.createEl("label", {cls: "vd-annotation-opacity"});
    const opacityValue = opacityLabel.createSpan();
    const slider = opacityLabel.createEl("input", {attr: {type: "range", "aria-label": "Opacity", min: "0", max: "100", step: "1"}});
    slider.value = String(this.mark.opacity ?? markOpacity(this.mark.style));
    let customOpacity = this.mark.opacity !== undefined;
    const appearance = () => ({
      color: color.value === "custom" ? this.mark.color : color.value as ReaderAnnotation["color"],
      customColor: color.value === "custom" ? picker.value : undefined,
      style: style.value as ReaderAnnotation["style"],
      opacity: customOpacity ? slider.valueAsNumber : undefined,
    });
    const updatePreview = () => {
      custom.hidden = color.value !== "custom";
      opacityValue.textContent = "Opacity · " + slider.value + "%";
      slider.setAttribute("aria-valuetext", slider.value + "%");
      applyMarkAppearance(preview, appearance());
    };
    color.addEventListener("change", updatePreview);
    picker.addEventListener("input", updatePreview);
    style.addEventListener("change", () => {
      if (!customOpacity) slider.value = String(markOpacity(style.value as ReaderAnnotation["style"]));
      updatePreview();
    });
    slider.addEventListener("input", () => { customOpacity = true; updatePreview(); });
    updatePreview();
    const note = root.createEl("label", {text: "Annotation (optional)"}).createEl("textarea", {attr: {rows: "3"}});
    note.value = this.mark.note;
    const actions = root.createDiv({cls:"vd-action-row"});
    let busy = false;
    const apply = async (replacement: ReaderAnnotation | null) => {
      if (busy) return;
      busy = true;
      try {
        await this.plugin.changeAnnotation(this.existing ? this.mark : null, replacement);
        this.close();
        this.afterSave?.();
        new Notice(replacement ? "Annotation saved" : "Annotation removed");
      } catch (error) {
        busy = false;
        new Notice(error instanceof Error ? error.message : "Could not save the annotation.");
      }
    };
    textButton(actions, "Save mark", () => void apply({...this.mark, ...appearance(), note: note.value.trim()}), "mod-cta");
    if (this.existing) textButton(actions, "Remove mark", () => void apply(null));
    textButton(actions, "Cancel", () => this.close());
  }
  onClose(): void { this.contentEl.empty(); }
}
