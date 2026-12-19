import { describe, expect, it } from "vitest";
import { KJV_DISPLAY_MODES, restoredKjvDisplayMode, showTaggedControls } from "../src/core/kjv-display";

describe("KJV display mode", () => {
  it("restores reading, word study and the attributed interlinear companion separately", () => {
    expect(KJV_DISPLAY_MODES).toEqual(["reading", "word-study", "interlinear"]);
    expect(restoredKjvDisplayMode("reading")).toBe("reading");
    expect(restoredKjvDisplayMode("word-study")).toBe("word-study");
    expect(restoredKjvDisplayMode("interlinear")).toBe("interlinear");
    expect(showTaggedControls(true, "interlinear")).toBe(false);
    for (const bad of [null, 10, "foobar", {}])
      expect(restoredKjvDisplayMode(bad)).toBe("word-study");
  });
  it("only gives tagged words interactive controls in the source word study mode", () => {
    expect(showTaggedControls(true, "word-study")).toBe(true);
    expect(showTaggedControls(true, "reading")).toBe(false);
    expect(showTaggedControls(false, "word-study")).toBe(false);
    expect(showTaggedControls(false, "reading")).toBe(false);
  });
});

it("shows optional identifiers only in tagged word-study mode", async () => {
  const { showInlineStrongs } = await import("../src/core/kjv-display");
  expect(showInlineStrongs(true, "word-study", true)).toBe(true);
  expect(showInlineStrongs(true, "word-study", false)).toBe(false);
  expect(showInlineStrongs(true, "reading", true)).toBe(false);
  expect(showInlineStrongs(false, "word-study", true)).toBe(false);
});
