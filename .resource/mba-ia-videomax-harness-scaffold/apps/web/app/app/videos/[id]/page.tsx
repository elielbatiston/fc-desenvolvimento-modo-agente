import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { AppShell } from "@/components/app/app-shell";
import { getCurrentSession } from "@/lib/session";
import { getVideoSummary, getVideoTranscription, listVideosForCookie } from "@/lib/videos-api";
import { DetailShell } from "./detail-shell";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export default async function VideoDetailPage({ params, searchParams }: PageProps) {
  const session = await getCurrentSession();
  if (!session.authenticated) redirect("/login");
  const { id } = await params;
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const [videos, transcription, summary] = await Promise.all([
    listVideosForCookie(cookieHeader),
    getVideoTranscription(id, cookieHeader),
    getVideoSummary(id, cookieHeader),
  ]);
  const video = videos.find((entry) => entry.id === id);
  if (!video || !transcription) {
    notFound();
  }

  const resolvedSearch = (await searchParams) ?? {};
  const testSeek = parseSeekParam(resolvedSearch["test_seek"]);

  return (
    <AppShell user={session.user} videoCount={videos.length}>
      <DetailShell
        summary={summary}
        testInitialSeek={testSeek}
        transcription={transcription}
        video={video}
      />
    </AppShell>
  );
}

function parseSeekParam(value: string | string[] | undefined): number | null {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw) return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
}
