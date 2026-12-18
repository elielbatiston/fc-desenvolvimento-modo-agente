import { describe, expect, it } from "vitest";
import type { TagListReadModel, TagQueries } from "@/domain/tag/tag.queries";
import { ListMyTagsUseCase } from "./list-my-tags.usecase";

describe("ListMyTagsUseCase", () => {
  it("returns_tags_sorted_alphabetically", async () => {
    const useCase = new ListMyTagsUseCase(
      new FakeTagQueries({
        "user-1": [
          { id: "t1", name: "rnn", usageCount: 0 },
          { id: "t2", name: "attention", usageCount: 0 },
          { id: "t3", name: "lecture", usageCount: 0 },
        ],
      }),
    );

    const output = await useCase.execute({ actorId: "user-1", page: 1, pageSize: 200 });

    expect(output.tags.map((tag) => tag.name)).toEqual(["attention", "lecture", "rnn"]);
  });

  it("includes_zero_usage_count_for_unused_tags", async () => {
    const useCase = new ListMyTagsUseCase(
      new FakeTagQueries({ "user-1": [{ id: "t1", name: "lecture", usageCount: 0 }] }),
    );

    const output = await useCase.execute({ actorId: "user-1", page: 1, pageSize: 200 });

    expect(output.tags[0]?.usageCount).toBe(0);
  });

  it("returns_only_actor_owned_tags", async () => {
    const useCase = new ListMyTagsUseCase(
      new FakeTagQueries({
        "user-1": [{ id: "t1", name: "lecture", usageCount: 0 }],
        "user-2": [{ id: "t2", name: "private", usageCount: 0 }],
      }),
    );

    const output = await useCase.execute({ actorId: "user-1", page: 1, pageSize: 200 });

    expect(output.tags.map((tag) => tag.name)).toEqual(["lecture"]);
  });
});

class FakeTagQueries implements TagQueries {
  constructor(private readonly tagsByUser: Record<string, TagListReadModel[]>) {}

  listForUserWithUsage(userId: string): Promise<TagListReadModel[]> {
    return Promise.resolve(this.tagsByUser[userId] ?? []);
  }
}
