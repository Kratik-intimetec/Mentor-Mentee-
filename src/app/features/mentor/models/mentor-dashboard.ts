export interface MentorDashboardSummary {
  name: string;
  role: string;
  activeMenteeCount: number;
  sessionsThisWeekCount: number;
  pendingRequestCount: number;
  averageRating: number | null;
}

export interface MentorUpcomingSession {
  id: number;
  menteeName: string;
  startsAtUtc: string;
  durationMinutes: number;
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
  skills: string[];
}

export interface MentorPendingFeedback {
  sessionId: number;
  menteeName: string;
  sessionStartsAtUtc: string;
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
