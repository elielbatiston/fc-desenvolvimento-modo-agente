import { describe, expect, it } from "vitest";
import { Folder } from "./folder.entity";

describe("Folder", () => {
  it("creates_folder_with_name_and_owner", () => {
    const folder = Folder.create({ userId: "user-1", name: "Courses" });

    expect(folder.userId).toBe("user-1");
    expect(folder.name).toBe("Courses");
    expect(folder.nameLowercase).toBe("courses");
    expect(typeof folder.id).toBe("string");
    expect(folder.id.length).toBeGreaterThan(0);
  });

  it("renames_folder_to_valid_name", () => {
    const folder = Folder.create({ userId: "user-1", name: "Courses" });

    folder.rename("Courses · NLP");

    expect(folder.name).toBe("Courses · NLP");
  });

  it("rejects_rename_to_invalid_name", () => {
    const folder = Folder.create({ userId: "user-1", name: "Courses" });

    expect(() => folder.rename("   ")).toThrow("1 to 80");
  });

  it("restore_returns_folder_with_provided_state", () => {
    const folder = Folder.restore({
      id: "770e8400-e29b-41d4-a716-446655440010",
      userId: "user-1",
      name: "Meetings",
      createdAt: new Date("2026-05-03T10:00:00.000Z"),
      updatedAt: new Date("2026-05-03T10:30:00.000Z"),
    });

    expect(folder.id).toBe("770e8400-e29b-41d4-a716-446655440010");
    expect(folder.name).toBe("Meetings");
    expect(folder.createdAt.toISOString()).toBe("2026-05-03T10:00:00.000Z");
  });
});
