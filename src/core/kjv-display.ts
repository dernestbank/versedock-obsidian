/** Retain the legacy display preference keys across Bible editions. */
export const KJV_DISPLAY_MODES = ["reading", "word-study", "interlinear"] as const;
export type KjvDisplayMode = typeof KJV_DISPLAY_MODES[number];

export function restoredKjvDisplayMode(value: unknown): KjvDisplayMode {
  return value === "reading" || value === "interlinear" ? value : "word-study";
}

export function showTaggedControls(hasStrongs: boolean, mode: KjvDisplayMode): boolean {
  return hasStrongs && mode === "word-study";
}

export function showInlineStrongs(hasStrongs: boolean, mode: KjvDisplayMode, enabled: boolean): boolean {
  return enabled && showTaggedControls(hasStrongs, mode);
}
