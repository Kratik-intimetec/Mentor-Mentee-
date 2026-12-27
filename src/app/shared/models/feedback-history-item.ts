export interface FeedbackHistoryItem {
  id: number;
  sessionId: number;
  otherPersonName: string;
  sessionTopic: string;
  sessionDateUtc: string;
  rating: number;
  comment: string;
  submittedAtUtc: string;
}
