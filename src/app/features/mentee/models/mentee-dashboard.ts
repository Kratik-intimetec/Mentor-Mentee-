import { Skill } from '../../auth/models/skill';

export interface MenteeDashboardSummary {
  name: string;
  role: string;
  upcomingSessionCount: number;
  currentMentorName: string | null;
}

export interface RecommendedMentor {
  userId: number;
  name: string;
  skills: string[];
  yearsOfExperience: number | null;
  rating: number;
}

export type MentorRequestState = 'None' | 'Pending' | 'YourMentor';

export interface MentorDirectoryItem {
  userId: number;
  name: string;
  skills: string[];
  yearsOfExperience: number | null;
  rating: number;
  requestState: MentorRequestState;
  canSendRequest: boolean;
}

export interface CreateMentorshipRequest {
  mentorUserId: number;
}

export interface MentorshipRequestCreated {
  requestId: number;
  requestState: MentorRequestState;
}

export type MeetingType = 'Online' | 'Offline';

export interface UpcomingSession {
  id: number;
  title: string;
  startsAtUtc: string;
  durationMinutes: number;
  mentorName: string;
  meetingLink: string | null;
  meetingType: MeetingType | string;
}

/** Full upcoming list from GET /api/mentee/sessions/upcoming */
export interface MenteeSession {
  id: number;
  topic: string;
  startTimeUtc: string;
  durationMinutes: number;
  meetingType: MeetingType | string;
  meetingLink: string | null;
  mentorName: string;
}

export interface MenteeProfile {
  userId: number;
  name: string;
  email: string;
  contactNumber: string | null;
  skills: Skill[];
}

export interface UpdateMenteeSkillsRequest {
  skillIds: number[];
}

export interface MenteePendingFeedback {
  sessionId: number;
  otherPersonUserId: number;
  otherPersonName: string;
}

export interface SubmitMenteeFeedbackRequest {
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
