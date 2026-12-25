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
  role: string;
  skills: Skill[];
}

export interface UpdateMenteeSkillsRequest {
  skillIds: number[];
}
