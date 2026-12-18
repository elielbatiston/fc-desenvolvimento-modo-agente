import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { describe, expect, it } from "vitest";
import { OpenAiWhisperTranscriptionGateway } from "./openai-whisper-transcription.gateway";

describe("OpenAiWhisperTranscriptionGateway", () => {
  it("normalizes_whisper_language_names_to_iso_codes", async () => {
    const audioPath = await writeTempAudio();
    const gateway = new OpenAiWhisperTranscriptionGateway(
      { apiKey: "test-key", model: "whisper-1", endpoint: "https://example.test/transcriptions" },
      () =>
        Promise.resolve(
          new Response(
            JSON.stringify({
              language: "english",
              segments: [{ start: 0, end: 1.2, text: " Hello there. " }],
            }),
            { status: 200 },
          ),
        ),
    );

    try {
      const result = await gateway.transcribe({ audioPath, videoId: "video-1" });

      expect(result.language).toBe("en");
      expect(result.segments).toEqual([
        { startSeconds: 0, endSeconds: 1.2, text: "Hello there." },
      ]);
    } finally {
      await rm(join(audioPath, ".."), { recursive: true, force: true });
    }
  });

  it("keeps_unknown_language_names_nullable", async () => {
    const audioPath = await writeTempAudio();
    const gateway = new OpenAiWhisperTranscriptionGateway(
      { apiKey: "test-key", model: "whisper-1", endpoint: "https://example.test/transcriptions" },
      () =>
        Promise.resolve(
          new Response(
            JSON.stringify({
              language: "unrecognized",
              segments: [{ start: 0, end: 1, text: "Oi." }],
            }),
            { status: 200 },
          ),
        ),
    );

    try {
      const result = await gateway.transcribe({ audioPath, videoId: "video-1" });

      expect(result.language).toBeNull();
    } finally {
      await rm(join(audioPath, ".."), { recursive: true, force: true });
    }
  });
});

async function writeTempAudio(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "videomax-whisper-"));
  const audioPath = join(dir, "audio.ogg");
  await writeFile(audioPath, "audio");
  return audioPath;
}
