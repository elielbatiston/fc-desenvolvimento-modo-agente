import { z } from "zod";
import { SummaryGenerationFailedError } from "@/domain/video/errors";
import { MalformedSummaryResponseError } from "@/domain/video-summary/errors";
import type { SummaryGateway, SummaryResult } from "@/domain/video/summary.gateway";

const responseSchema = z.object({
  overview: z.string().min(1),
  key_topics: z.array(z.string().min(1)),
});

export type OpenAiSummaryConfig = {
  apiKey: string;
  model: string;
  endpoint?: string;
};

type FetchInput = { method: "POST"; headers: Record<string, string>; body: string };

const SYSTEM_PROMPT =
  "You are an assistant that summarizes a video transcription in English. Output strict JSON matching the provided schema. The overview is one short paragraph. The key_topics list contains 3 to 8 short phrases.";

export class OpenAiSummaryGateway implements SummaryGateway {
  constructor(
    private readonly config: OpenAiSummaryConfig,
    private readonly fetcher: (url: string, init: FetchInput) => Promise<Response> = (url, init) => fetch(url, init),
  ) {}

  async summarize(input: { transcriptionText: string; videoId: string }): Promise<SummaryResult> {
    if (!this.config.apiKey) {
      throw new SummaryGenerationFailedError("OPENAI_API_KEY is not configured");
    }
    const endpoint = this.config.endpoint ?? "https://api.openai.com/v1/chat/completions";
    const payload = buildPayload(this.config.model, input.transcriptionText);

    const response = await this.fetcher(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.config.apiKey}`,
      },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      const text = await response.text().catch(() => "");
      throw new SummaryGenerationFailedError(
        `summary request failed (${response.status}): ${text}`,
      );
    }
    return parseSummaryResponse(await response.json());
  }
}

function buildPayload(model: string, transcriptionText: string): unknown {
  return {
    model,
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "video_summary",
        strict: true,
        schema: {
          type: "object",
          additionalProperties: false,
          properties: {
            overview: { type: "string" },
            key_topics: { type: "array", items: { type: "string" } },
          },
          required: ["overview", "key_topics"],
        },
      },
    },
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: transcriptionText },
    ],
  };
}

function parseSummaryResponse(raw: unknown): SummaryResult {
  const choices = (raw as { choices?: { message?: { content?: string } }[] }).choices;
  const content = choices?.[0]?.message?.content;
  if (typeof content !== "string") {
    throw new MalformedSummaryResponseError("response missing message content");
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new MalformedSummaryResponseError("response content is not valid JSON");
  }
  const result = responseSchema.safeParse(parsed);
  if (!result.success) {
    throw new MalformedSummaryResponseError(`schema mismatch: ${result.error.message}`);
  }
  return { overview: result.data.overview, keyTopics: result.data.key_topics };
}
