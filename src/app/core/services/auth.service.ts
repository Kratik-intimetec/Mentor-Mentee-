import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LoginRequest } from '../../features/auth/models/login-request';
import { LoginResponse } from '../../features/auth/models/login-response';
import { UserProfile } from '../models/user-profile';
import { isJwtExpired } from '../utils/jwt.utils';

const TOKEN_KEY = 'access_token';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly authBaseUrl = `${environment.apiUrl}/auth`;
  private readonly router = inject(Router);

  constructor(private readonly http: HttpClient) {}

  login(request: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.authBaseUrl}/login`, request).pipe(
      tap((response) => {
        if (response.success && response.token) {
          this.setToken(response.token);
        }
      })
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
    return this.getActiveToken() !== null;
  }

  private setToken(token: string): void {
    localStorage.setItem(TOKEN_KEY, token);
  }
}