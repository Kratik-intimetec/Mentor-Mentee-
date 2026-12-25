import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  CreateMentorshipRequest,
  MenteeDashboardSummary,
  MenteeProfile,
  MentorDirectoryItem,
  MentorshipRequestCreated,
  RecommendedMentor,
  UpcomingSession,
  UpdateMenteeSkillsRequest
} from '../models/mentee-dashboard';

@Injectable({
  providedIn: 'root'
})
export class MenteeApiService {
  private readonly baseUrl = `${environment.apiUrl}/mentee`;

  constructor(private readonly http: HttpClient) {}

  getSummary(): Observable<MenteeDashboardSummary> {
    return this.http.get<MenteeDashboardSummary>(`${this.baseUrl}/dashboard/summary`);
  }

  getRecommendedMentors(): Observable<RecommendedMentor[]> {
    return this.http.get<RecommendedMentor[]>(`${this.baseUrl}/dashboard/recommended-mentors`);
  }

  getUpcomingSessions(): Observable<UpcomingSession[]> {
    return this.http.get<UpcomingSession[]>(`${this.baseUrl}/dashboard/upcoming-sessions`);
  }

  getMentors(): Observable<MentorDirectoryItem[]> {
    return this.http.get<MentorDirectoryItem[]>(`${this.baseUrl}/mentors`);
  }

  createMentorshipRequest(request: CreateMentorshipRequest): Observable<MentorshipRequestCreated> {
    return this.http.post<MentorshipRequestCreated>(`${this.baseUrl}/mentorship-requests`, request);
  }

  getProfile(): Observable<MenteeProfile> {
    return this.http.get<MenteeProfile>(`${this.baseUrl}/profile`);
  }

  updateSkills(request: UpdateMenteeSkillsRequest): Observable<MenteeProfile> {
    return this.http.put<MenteeProfile>(`${this.baseUrl}/profile/skills`, request);
  }
}
