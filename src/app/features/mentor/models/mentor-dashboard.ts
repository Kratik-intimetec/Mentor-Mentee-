export interface MentorDashboardSummary {
  name: string;
  role: string;
  activeMenteeCount: number;
  sessionsThisWeekCount: number;
  pendingRequestCount: number;
  averageRating: number;
}

export interface MentorUpcomingSession {
  id: number;
  topic: string;
  menteeName: string;
  startsAtUtc: string;
  durationMinutes: number;
  meetingType: string;
  meetingLink: string | null;
}

export interface MentorMenteeRequest {
  id: number;
  menteeName: string;
  requestedSkills: string[];
}

export interface MentorMentee {
  menteeUserId: number;
  name: string;
  email: string;
  skills: string[];
}

export type ScheduleMeetingType = 'Offline' | 'Online';

export interface ScheduleMeetingMentee {
  menteeUserId: number;
  name: string;
  email: string;
}

export interface ScheduleMeetingDraft {
  meetingTopic: string;
  dateTime: string;
  durationMinutes: number;
  meetingType: ScheduleMeetingType;
  meetingLink: string;
  menteeUserIds: number[];
}

export interface CreateMentorSessionRequest {
  topic: string;
  startTimeUtc: string;
  durationMinutes: number;
  meetingType: ScheduleMeetingType;
  meetingLink: string | null;
  menteeUserIds: number[];
}

export type RescheduleMentorSessionRequest = CreateMentorSessionRequest;

export interface MentorSessionParticipant {
  menteeUserId: number;
  name: string;
  email: string;
}

export interface MentorSession {
  id: number;
  topic: string;
  startTimeUtc: string;
  durationMinutes: number;
  meetingType: string;
  meetingLink: string | null;
  participants: MentorSessionParticipant[];
}

export interface MentorPendingFeedback {
  sessionId: number;
  otherPersonUserId: number;
  otherPersonName: string;
}

export interface SubmitMentorFeedbackRequest {
  menteeId: number;
  rating: number;
  comment: string;
}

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

export interface MentorCertificateSummary {
  id: number;
  skillName: string;
  fileName: string;
}

export interface MentorProfile {
  userId: number;
  name: string;
  email: string;
  contactNumber: string | null;
  skills: string[];
  yearsOfExperience: number | null;
  certificates: MentorCertificateSummary[];
}

export interface UpdateMentorSkillsRequest {
  skills: string[];
  certificateUploadIds: string[];
}
