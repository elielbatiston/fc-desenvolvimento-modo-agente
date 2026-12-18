import { describe, expect, it } from "vitest";
import { Folder } from "@/domain/folder/folder.entity";
import { Video } from "@/domain/video/video.entity";
import { InMemoryFolderRepository } from "@/infra/repository/folder/folder.in-memory-repository";
import { InMemoryVideoRepository } from "@/infra/repository/video/video.in-memory-repository";
import { InMemoryFolderQueries } from "./folder.in-memory-queries";

describe("InMemoryFolderQueries", () => {
  it("lists_folders_with_video_counts", async () => {
    const videos = new InMemoryVideoRepository();
    const folders = new InMemoryFolderRepository(videos);
    const courses = Folder.create({ userId: "user-1", name: "Courses" });
    const meetings = Folder.create({ userId: "user-1", name: "Meetings" });
    const archive = Folder.create({ userId: "user-1", name: "Archive" });
    const otherUserFolder = Folder.create({ userId: "user-2", name: "Foreign" });
    await folders.save(courses);
    await folders.save(meetings);
    await folders.save(archive);
    await folders.save(otherUserFolder);

    const inCoursesA = makeVideo("user-1", "vid-a");
    inCoursesA.assignToFolder(courses.id);
    const inCoursesB = makeVideo("user-1", "vid-b");
    inCoursesB.assignToFolder(courses.id);
    const unfiled = makeVideo("user-1", "vid-c");
    await videos.save(inCoursesA);
    await videos.save(inCoursesB);
    await videos.save(unfiled);

    const queries = new InMemoryFolderQueries(folders, videos);

    const list = await queries.listByOwner("user-1");

    expect(list.map((entry) => entry.name)).toEqual(["Archive", "Courses", "Meetings"]);
    const courseEntry = list.find((entry) => entry.name === "Courses");
    expect(courseEntry?.videoCount).toBe(2);
    const meetingsEntry = list.find((entry) => entry.name === "Meetings");
    expect(meetingsEntry?.videoCount).toBe(0);
  });
});

function makeVideo(userId: string, originalFilename: string): Video {
  return Video.create({
    userId,
    originalFilename,
    fileSizeBytes: 1024,
    containerFormat: "mp4",
    storagePath: `/storage/${originalFilename}`,
  });
}
