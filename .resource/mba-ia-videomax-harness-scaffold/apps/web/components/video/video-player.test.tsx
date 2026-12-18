import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TranscriptionContextProvider } from "@/lib/transcription-context";
import { PLAYBACK_SPEEDS } from "./video-player-controls";
import { VideoPlayer } from "./video-player";

describe("VideoPlayer", () => {
  it("exposes_exactly_the_documented_playback_speeds", () => {
    expect(PLAYBACK_SPEEDS).toEqual([0.5, 0.75, 1, 1.25, 1.5, 2]);
  });

  it("renders_video_element_pointing_at_the_provided_src", () => {
    const markup = renderToStaticMarkup(
      <TranscriptionContextProvider detectedLanguage={null} onSeek={() => undefined} segments={[]}>
        <VideoPlayer src="/media/videos/abc" />
      </TranscriptionContextProvider>,
    );
    expect(markup).toContain('src="/media/videos/abc"');
    expect(markup).toContain("data-testid=\"video-player-element\"");
  });

  it("renders_focusable_player_container_for_keyboard_shortcuts", () => {
    const markup = renderToStaticMarkup(
      <TranscriptionContextProvider detectedLanguage={null} onSeek={() => undefined} segments={[]}>
        <VideoPlayer src="/media/videos/abc" />
      </TranscriptionContextProvider>,
    );
    expect(markup).toContain('tabindex="0"');
  });
});
