import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { basename } from "node:path";
import { TranscriptionServiceUnavailableError } from "@/domain/video/errors";
import type {
  TranscribedSegment,
  TranscriptionGateway,
  TranscriptionResult,
} from "@/domain/video/transcription.gateway";

type WhisperVerboseResponse = {
  language?: string;
  segments?: { start: number; end: number; text: string }[];
};

type FetchInput = { method: "POST"; headers: Record<string, string>; body: FormData };

export type OpenAiWhisperConfig = {
  apiKey: string;
  model: string;
  endpoint?: string;
};

export class OpenAiWhisperTranscriptionGateway implements TranscriptionGateway {
  constructor(
    private readonly config: OpenAiWhisperConfig,
    private readonly fetcher: (url: string, init: FetchInput) => Promise<Response> = (url, init) => fetch(url, init),
  ) {}

  async transcribe(input: { audioPath: string; videoId: string }): Promise<TranscriptionResult> {
    if (!this.config.apiKey) {
      throw new TranscriptionServiceUnavailableError("OPENAI_API_KEY is not configured");
    }
    const endpoint = this.config.endpoint ?? "https://api.openai.com/v1/audio/transcriptions";
    const form = await buildForm(input.audioPath, this.config.model);

    const response = await this.fetcher(endpoint, {
      method: "POST",
      headers: { Authorization: `Bearer ${this.config.apiKey}` },
      body: form,
    });

    if (!response.ok) {
      const text = await response.text().catch(() => "");
      throw new TranscriptionServiceUnavailableError(
        `Whisper request failed (${response.status}): ${text}`,
      );
    }
    const body = (await response.json()) as WhisperVerboseResponse;
    return parseWhisperResponse(body);
  }
}

async function buildForm(audioPath: string, model: string): Promise<FormData> {
  const stats = await stat(audioPath);
  const stream = createReadStream(audioPath);
  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk as string));
  }
  const buffer = Buffer.concat(chunks);
  const file = new File([buffer], basename(audioPath), { type: "audio/ogg" });
  const form = new FormData();
  form.set("file", file);
  form.set("model", model);
  form.set("response_format", "verbose_json");
  if (stats.size === 0) {
    throw new TranscriptionServiceUnavailableError("audio file is empty");
  }
  return form;
}

function parseWhisperResponse(body: WhisperVerboseResponse): TranscriptionResult {
  const segments = (body.segments ?? []).map(
    (segment): TranscribedSegment => ({
      startSeconds: segment.start,
      endSeconds: segment.end,
      text: segment.text.trim(),
    }),
  );
  if (segments.length === 0) {
    throw new TranscriptionServiceUnavailableError("Whisper returned no segments");
  }
  return { segments, language: normalizeWhisperLanguage(body.language) };
}

function normalizeWhisperLanguage(value: string | null | undefined): string | null {
  if (!value) return null;
  const normalized = value.trim().toLowerCase();
  if (/^[a-z]{2}$/.test(normalized)) return normalized;
  return whisperLanguageCodes[normalized] ?? null;
}

const whisperLanguageCodes: Record<string, string> = {
  afrikaans: "af",
  arabic: "ar",
  armenian: "hy",
  azerbaijani: "az",
  belarusian: "be",
  bosnian: "bs",
  bulgarian: "bg",
  catalan: "ca",
  chinese: "zh",
  croatian: "hr",
  czech: "cs",
  danish: "da",
  dutch: "nl",
  english: "en",
  estonian: "et",
  finnish: "fi",
  french: "fr",
  galician: "gl",
  german: "de",
  greek: "el",
  hebrew: "he",
  hindi: "hi",
  hungarian: "hu",
  icelandic: "is",
  indonesian: "id",
  italian: "it",
  japanese: "ja",
  kannada: "kn",
  kazakh: "kk",
  korean: "ko",
  latvian: "lv",
  lithuanian: "lt",
  macedonian: "mk",
  malay: "ms",
  marathi: "mr",
  maori: "mi",
  nepali: "ne",
  norwegian: "no",
  persian: "fa",
  polish: "pl",
  portuguese: "pt",
  romanian: "ro",
  russian: "ru",
  serbian: "sr",
  slovak: "sk",
  slovenian: "sl",
  spanish: "es",
  swahili: "sw",
  swedish: "sv",
  tagalog: "tl",
  tamil: "ta",
  thai: "th",
  turkish: "tr",
  ukrainian: "uk",
  urdu: "ur",
  vietnamese: "vi",
  welsh: "cy",
};
