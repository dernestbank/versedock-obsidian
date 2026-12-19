import type { MarkPart } from "../core/annotations";
import { selectedMarkParts } from "./reader-annotation-text";

/** Keep a finished selection available while mobile handles or keyboard focus dismiss the native range. */
export function bindReaderAnnotationTools(
  passage: HTMLElement,
  markButton: HTMLButtonElement,
  status: HTMLElement,
  open: (parts: MarkPart[]) => void,
  signal: AbortSignal,
): void {
  const document = passage.ownerDocument;
  const reader = passage.closest(".vd-reader");
  const options = { signal };
  let captured: MarkPart[] = [];

  const liveRange = () => {
    const selection = document.getSelection();
    return selection?.rangeCount && !selection.isCollapsed ? selection.getRangeAt(0) : null;
  };
  const updateStatus = () => {
    status.textContent = captured.length ? "Phrase selected. Use the highlighter to mark it." : "";
    status.hidden = !status.textContent;
  };
  const remember = () => {
    const range = liveRange();
    if (!range) return;
    captured = selectedMarkParts(passage, range, []);
    updateStatus();
  };
  document.addEventListener("selectionchange", remember, options);
  document.addEventListener("pointerdown", event => {
    const target = event.target as Node | null;
    if (!event.isPrimary || !target || markButton.contains(target)) return;
    if (captured.length) {
      captured = [];
      updateStatus();
    }
  }, { signal, capture: true });

  markButton.addEventListener("click", () => {
    const range = liveRange();
    const selected = Array.from(passage.querySelectorAll<HTMLElement>(".is-selected .vd-verse-text"), el => el.dataset.reference!);
    const parts = range ? selectedMarkParts(passage, range, []) :
      captured.length ? captured : selectedMarkParts(passage, null, selected);
    captured = [];
    updateStatus();
    if (parts.length) document.getSelection()?.removeAllRanges();
    open(parts);
  }, options);

  document.addEventListener("keydown", event => {
    if (event.key !== "Escape" || !captured.length) return;
    const origin = event.target as Element | null;
    if (!origin || !reader?.contains(origin) ||
        origin.closest?.("input,textarea,select,[contenteditable],.vd-type-popover,.vd-link-popover")) return;
    document.getSelection()?.removeAllRanges();
    captured = [];
    updateStatus();
  }, { signal, capture: true });
}
