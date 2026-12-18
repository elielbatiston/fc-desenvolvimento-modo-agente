import { Id } from "@/domain/_shared/id.vo";
import { InvalidSummaryError } from "./errors";

type CreateProps = {
  videoId: string;
  overview: string;
  keyTopics: string[];
};

type RestoreProps = CreateProps & {
  id: string;
  createdAt: Date;
  updatedAt: Date;
};

export class VideoSummary {
  private constructor(
    private readonly summaryId: string,
    private readonly video: string,
    private readonly overviewText: string,
    private readonly topics: string[],
    private readonly created: Date,
    private readonly updated: Date,
  ) {}

  static create(props: CreateProps): VideoSummary {
    const overview = validateOverview(props.overview);
    const topics = validateTopics(props.keyTopics);
    return new VideoSummary(
      Id.generateValue(),
      props.videoId,
      overview,
      topics,
      new Date(),
      new Date(),
    );
  }

  static restore(props: RestoreProps): VideoSummary {
    const overview = validateOverview(props.overview);
    const topics = validateTopics(props.keyTopics);
    return new VideoSummary(
      props.id,
      props.videoId,
      overview,
      topics,
      props.createdAt,
      props.updatedAt,
    );
  }

  get id(): string {
    return this.summaryId;
  }

  get videoId(): string {
    return this.video;
  }

  get overview(): string {
    return this.overviewText;
  }

  get keyTopics(): string[] {
    return [...this.topics];
  }

  get createdAt(): Date {
    return this.created;
  }

  get updatedAt(): Date {
    return this.updated;
  }

  toJSON(): never {
    throw new Error("Do not serialize VideoSummary directly. Use a summary output DTO.");
  }
}

function validateOverview(value: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new InvalidSummaryError(value ?? "<empty>", "non-empty overview text");
  }
  return value;
}

function validateTopics(value: string[]): string[] {
  if (!Array.isArray(value)) {
    throw new InvalidSummaryError(String(value), "array of strings");
  }
  return value.map((topic, index) => {
    if (typeof topic !== "string" || topic.trim().length === 0) {
      throw new InvalidSummaryError(String(topic), `non-empty key topic at index ${index}`);
    }
    return topic;
  });
}
