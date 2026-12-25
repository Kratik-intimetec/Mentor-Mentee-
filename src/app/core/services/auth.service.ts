import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CertificateVerifyResponse } from '../../features/auth/models/certificate-verify-response';
import { LoginRequest } from '../../features/auth/models/login-request';
import { LoginResponse } from '../../features/auth/models/login-response';
import {
  MentorQuizResponse,
  MentorQuizSubmitRequest,
  MentorQuizSubmitResponse
} from '../../features/auth/models/mentor-quiz';
import { RegisterRequest } from '../../features/auth/models/register-request';
import { Skill } from '../../features/auth/models/skill';
import { UserProfile } from '../models/user-profile';
import { getTokenPurpose, getTokenRole, isJwtExpired } from '../utils/jwt.utils';

const TOKEN_KEY = 'access_token';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly authBaseUrl = `${environment.apiUrl}/auth`;
  private readonly apiBaseUrl = environment.apiUrl;
  private readonly router = inject(Router);

  constructor(private readonly http: HttpClient) {}

  login(request: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.authBaseUrl}/login`, request).pipe(
      tap((response) => this.storeTokenIfPresent(response))
    );
  }

  register(request: RegisterRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.authBaseUrl}/register`, request).pipe(
      tap((response) => this.storeTokenIfPresent(response))
    );
  }

  getSkills(): Observable<Skill[]> {
    return this.http.get<Skill[]>(`${this.apiBaseUrl}/skills`);
  }

  getMentorSkills(): Observable<Skill[]> {
    return this.http.get<Skill[]>(`${this.apiBaseUrl}/mentor-skills`);
  }

  verifyMentorCertificate(file: File, skillName: string): Observable<CertificateVerifyResponse> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('skillName', skillName);
    return this.http.post<CertificateVerifyResponse>(
      `${this.apiBaseUrl}/mentor-certificates/verify`,
      formData
    );
  }

  createOrGetMentorQuiz(): Observable<MentorQuizResponse> {
    return this.http.post<MentorQuizResponse>(`${this.apiBaseUrl}/mentor-quiz`, {});
  }

  submitMentorQuiz(request: MentorQuizSubmitRequest): Observable<MentorQuizSubmitResponse> {
    return this.http.post<MentorQuizSubmitResponse>(`${this.apiBaseUrl}/mentor-quiz/submit`, request).pipe(
      tap((response) => {
        if (response.passed && response.token) {
          this.setToken(response.token);
        }
      })
    );
  }

  deleteFailedMentorRegistration(): Observable<void> {
    return this.http.delete<void>(`${this.apiBaseUrl}/mentor-quiz/registration`).pipe(
      tap(() => this.clearSession())
    );
  }

  getCurrentUser(): Observable<UserProfile> {
    return this.http.get<UserProfile>(`${this.authBaseUrl}/me`);
  }

  logout(): void {
    this.clearSession();
  }

  clearSession(): void {
    localStorage.removeItem(TOKEN_KEY);
  }

  handleUnauthorized(): void {
    this.clearSession();
    void this.router.navigate(['/login']);
  }

  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  getActiveToken(): string | null {
    const token = this.getToken();
    if (!token) {
      return null;
    }
    if (isJwtExpired(token)) {
      this.clearSession();
      return null;
    }
    return token;
  }

  isAuthenticated(): boolean {
    const token = this.getActiveToken();
    return !!token && getTokenPurpose(token) === 'access';
  }

  hasQuizSession(): boolean {
    const token = this.getActiveToken();
    return !!token && getTokenPurpose(token) === 'quiz';
  }

  getRole(): 'Mentor' | 'Mentee' | null {
    const token = this.getActiveToken();
    return token ? getTokenRole(token) : null;
  }

  getHomeRoute(): string {
    const role = this.getRole();
    if (role === 'Mentor') {
      return '/mentor/dashboard';
    }
    if (role === 'Mentee') {
      return '/mentee/dashboard';
    }
    return '/login';
  }

  private storeTokenIfPresent(response: LoginResponse): void {
    if (response.token) {
      this.setToken(response.token);
    }
  }

  private setToken(token: string): void {
    localStorage.setItem(TOKEN_KEY, token);
  }
}
