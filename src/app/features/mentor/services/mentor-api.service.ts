import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  CreateMentorSessionRequest,
  FeedbackHistoryItem,
  MentorDashboardSummary,
  MentorMentee,
  MentorMenteeRequest,
  MentorPendingFeedback,
  MentorProfile,
  MentorSession,
  MentorUpcomingSession,
  RescheduleMentorSessionRequest,
  SubmitMentorFeedbackRequest,
  UpdateMentorSkillsRequest
} from '../models/mentor-dashboard';

@Injectable({
  providedIn: 'root'
})
export class MentorApiService {
  private readonly baseUrl = `${environment.apiUrl}/mentor`;

  constructor(private readonly http: HttpClient) {}

  getSummary(timeZoneOffsetMinutes: number = -new Date().getTimezoneOffset()): Observable<MentorDashboardSummary> {
    const params = new HttpParams().set('timeZoneOffsetMinutes', timeZoneOffsetMinutes.toString());
    return this.http.get<MentorDashboardSummary>(`${this.baseUrl}/dashboard/summary`, { params });
  }

  getUpcomingSessions(): Observable<MentorUpcomingSession[]> {
    return this.http.get<MentorUpcomingSession[]>(`${this.baseUrl}/dashboard/upcoming-sessions`);
  }

  /** Sessions page: GET /api/mentor/sessions/upcoming */
  getUpcomingMentorSessions(): Observable<MentorSession[]> {
    return this.http.get<MentorSession[]>(`${this.baseUrl}/sessions/upcoming`);
  }

  createSession(request: CreateMentorSessionRequest): Observable<MentorSession> {
    return this.http.post<MentorSession>(`${this.baseUrl}/sessions`, request);
  }

  getMentorSession(sessionId: number): Observable<MentorSession> {
    return this.http.get<MentorSession>(`${this.baseUrl}/sessions/${sessionId}`);
  }

  rescheduleSession(
    sessionId: number,
    request: RescheduleMentorSessionRequest
  ): Observable<MentorSession> {
    return this.http.put<MentorSession>(`${this.baseUrl}/sessions/${sessionId}`, request);
  }

  getMenteeRequests(): Observable<MentorMenteeRequest[]> {
    return this.http.get<MentorMenteeRequest[]>(`${this.baseUrl}/dashboard/mentee-requests`);
  }

  getMentees(): Observable<MentorMentee[]> {
    return this.http.get<MentorMentee[]>(`${this.baseUrl}/mentees`);
  }

  acceptMenteeRequest(requestId: number): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/mentee-requests/${requestId}/accept`, {});
  }

  rejectMenteeRequest(requestId: number): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/mentee-requests/${requestId}/reject`, {});
  }

  getPendingFeedback(): Observable<MentorPendingFeedback[]> {
    return this.http.get<MentorPendingFeedback[]>(`${this.baseUrl}/feedback/pending`);
  }

  submitSessionFeedback(
    sessionId: number,
    request: SubmitMentorFeedbackRequest
  ): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/sessions/${sessionId}/feedback`, request);
  }

  getFeedbackHistory(): Observable<FeedbackHistoryItem[]> {
    return this.http.get<FeedbackHistoryItem[]>(`${this.baseUrl}/feedback/history`);
  }

  getProfile(): Observable<MentorProfile> {
    return this.http.get<MentorProfile>(`${this.baseUrl}/profile`);
  }

  updateSkills(request: UpdateMentorSkillsRequest): Observable<MentorProfile> {
    return this.http.put<MentorProfile>(`${this.baseUrl}/profile/skills`, request);
  }

  downloadCertificate(certificateId: number): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/profile/certificates/${certificateId}`, {
      responseType: 'blob'
    });
  }
}
