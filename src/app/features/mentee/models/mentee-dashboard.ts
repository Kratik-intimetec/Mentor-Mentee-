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

export interface UpcomingSession {
  id: number;
  title: string;
  startsAtUtc: string;
  durationMinutes: number;
  mentorName: string;
  meetingLink: string | null;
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
