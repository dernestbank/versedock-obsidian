import type { MarkPart } from "../core/annotations";
import { selectedMarkParts, SCRIPTURE_TEXT_SELECTOR } from "./reader-annotation-text";

/** Keep a finished selection available while mobile handles or keyboard focus dismiss the native range. */
export function bindReaderAnnotationTools(
  passage: HTMLElement,
  markButton: HTMLButtonElement,
  drawButton: HTMLButtonElement,
  status: HTMLElement,
  open: (parts: MarkPart[]) => void,
  signal: AbortSignal,
): void {
  const document = passage.ownerDocument;
  const reader = passage.closest(".vd-reader");
  const options = { signal };
  let captured: MarkPart[] = [];
  let drawing = false;
  let suppressClick = false;
  let stroke: { id: number; start: Range; end: Range } | null = null;

  const liveRange = () => {
    const selection = document.getSelection();
    return selection?.rangeCount && !selection.isCollapsed ? selection.getRangeAt(0) : null;
  };
  const updateStatus = () => {
    status.classList.toggle("is-drawing", drawing);
    status.textContent = drawing ? "Drag across the words to mark with a finger or stylus." :
      captured.length ? "Phrase selected. Use the highlighter to mark it." : "";
    status.hidden = !status.textContent;
  };
  const remember = () => {
    const range = liveRange();
    if (drawing || !range) return;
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
    suppressClick = false;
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

  const setDrawing = (enabled: boolean) => {
    drawing = enabled;
    passage.classList.toggle("is-drawing-annotation", enabled);
    drawButton.setAttribute("aria-pressed", String(enabled));
    updateStatus();
  };
  const endStroke = () => {
    if (!stroke) return;
    const { id } = stroke;
    stroke = null;
    document.getSelection()?.removeAllRanges();
    if (passage.hasPointerCapture(id)) passage.releasePointerCapture(id);
  };
  signal.addEventListener("abort", endStroke, { once: true });
  drawButton.addEventListener("click", () => {
    endStroke();
    document.getSelection()?.removeAllRanges();
    captured = [];
    setDrawing(!drawing);
  }, options);
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape" || (!captured.length && !drawing)) return;
    const origin = event.target as Element | null;
    if (!origin || !reader?.contains(origin) ||
        origin.closest?.("input,textarea,select,[contenteditable],.vd-type-popover,.vd-link-popover")) return;
    if (drawing) {
      event.preventDefault();
      event.stopPropagation();
    }
    endStroke();
    document.getSelection()?.removeAllRanges();
    captured = [];
    setDrawing(false);
  }, { signal, capture: true });

  const caretAt = (event: PointerEvent) => {
    const { clientX: x, clientY: y } = event;
    const range = document.createRange();
    const caret = document.caretPositionFromPoint?.(x, y);
    const fallback = caret ? null : document.caretRangeFromPoint?.(x, y);
    const node = caret?.offsetNode ?? fallback?.startContainer;
    if (!node || !passage.contains(node)) return null;
    const element = node.nodeType === 1 ? node as Element : node.parentElement;
    if (!element?.closest(SCRIPTURE_TEXT_SELECTOR) || element.closest(".vd-inline-strongs")) return null;
    range.setStart(node, caret ? caret.offset : fallback?.startOffset ?? 0);
    range.collapse(true);
    return range;
  };
  const strokeRange = () => {
    if (!stroke) return null;
    const { start, end } = stroke;
    const forward = start.compareBoundaryPoints(Range.START_TO_START, end) <= 0;
    const first = forward ? start : end;
    const last = forward ? end : start;
    const range = first.cloneRange();
    range.setEnd(last.startContainer, last.startOffset);
    return range;
  };
  passage.addEventListener("pointerdown", event => {
    if (!drawing || stroke || !event.isPrimary || event.button !== 0) return;
    const caret = caretAt(event);
    if (!caret) return;
    event.preventDefault();
    stroke = { id: event.pointerId, start: caret, end: caret };
    suppressClick = true;
    passage.setPointerCapture(event.pointerId);
  }, options);
  passage.addEventListener("pointermove", event => {
    if (!stroke || event.pointerId !== stroke.id) return;
    stroke.end = caretAt(event) ?? stroke.end;
    const range = strokeRange();
    const selection = document.getSelection();
    selection?.removeAllRanges();
    if (range && !range.collapsed) selection?.addRange(range);
  }, options);
  passage.addEventListener("pointerup", event => {
    if (!stroke || event.pointerId !== stroke.id) return;
    stroke.end = caretAt(event) ?? stroke.end;
    const range = strokeRange();
    const parts = range && !range.collapsed ? selectedMarkParts(passage, range, []) : [];
    endStroke();
    if (!parts.length) return;
    setDrawing(false);
    open(parts);
  }, options);
  for (const type of ["pointercancel", "lostpointercapture"] as const) {
    passage.addEventListener(type, event => {
      if (event.pointerId === stroke?.id) endStroke();
    }, options);
  }
  passage.addEventListener("click", event => {
    if (!suppressClick) return;
    suppressClick = false;
    event.preventDefault();
    event.stopPropagation();
  }, { signal, capture: true });
}
