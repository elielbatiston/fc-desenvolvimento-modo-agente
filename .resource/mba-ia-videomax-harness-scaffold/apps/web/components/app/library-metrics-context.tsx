"use client";

import type { ReactNode } from "react";
import { createContext, useContext, useMemo } from "react";
import type { VideoSummary } from "@/lib/videos-api";

type LibraryMetricsApi = {
  notifyVideoUploaded: (video: VideoSummary) => void;
  notifyVideoMoved: (
    videoId: string,
    prevFolderId: string | null,
    nextFolderId: string | null,
  ) => void;
  notifyVideoDeleted: (folderId: string | null) => void;
};

const LibraryMetricsContext = createContext<LibraryMetricsApi | null>(null);

type LibraryMetricsProviderProps = {
  children: ReactNode;
  notifyVideoUploaded: LibraryMetricsApi["notifyVideoUploaded"];
  notifyVideoMoved: LibraryMetricsApi["notifyVideoMoved"];
  notifyVideoDeleted: LibraryMetricsApi["notifyVideoDeleted"];
};

export function LibraryMetricsProvider({
  children,
  notifyVideoUploaded,
  notifyVideoMoved,
  notifyVideoDeleted,
}: LibraryMetricsProviderProps) {
  const value = useMemo(
    () => ({ notifyVideoUploaded, notifyVideoMoved, notifyVideoDeleted }),
    [notifyVideoUploaded, notifyVideoMoved, notifyVideoDeleted],
  );
  return <LibraryMetricsContext.Provider value={value}>{children}</LibraryMetricsContext.Provider>;
}

export function useLibraryMetrics(): LibraryMetricsApi | null {
  return useContext(LibraryMetricsContext);
}
