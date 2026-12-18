import { describe, expect, it } from "vitest";
import { DefaultThumbnailGateway } from "./default-thumbnail.gateway";

describe("DefaultThumbnailGateway", () => {
  it("returns_placeholder_thumbnail", async () => {
    const gateway = new DefaultThumbnailGateway();

    await expect(gateway.extract()).resolves.toEqual({ state: "placeholder", path: null });
  });
});
