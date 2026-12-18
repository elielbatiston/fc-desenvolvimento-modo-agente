export type SummaryResult = {
  overview: string;
  keyTopics: string[];
};

export interface SummaryGateway {
  summarize(input: { transcriptionText: string; videoId: string }): Promise<SummaryResult>;
}
