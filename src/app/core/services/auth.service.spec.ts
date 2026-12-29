import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { createJwtWithExpiry } from '../utils/jwt.utils';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;
  let router: jasmine.SpyObj<Router>;

  beforeEach(() => {
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);
    router.navigate.and.returnValue(Promise.resolve(true));

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: Router, useValue: router },
        AuthService
      ]
    });

    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
    localStorage.clear();
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('stores the token only when login succeeds and a token is returned', () => {
    service.login({ email: 'test@example.com', password: 'Password123!' }).subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}/auth/login`);
    expect(req.request.method).toBe('POST');
    req.flush({ userId: 1, email: 'test@example.com', fullName: 'Test User', token: 'jwt-token' });

    expect(service.getToken()).toBe('jwt-token');
  });

  it('stores the token when register succeeds', () => {
    service
      .register({
        name: 'Test User',
        email: 'test@example.com',
        contactNumber: '9876543210',
        password: 'Password123!',
        role: 'Mentee',
        skillIds: [1]
      })
      .subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}/auth/register`);
    expect(req.request.method).toBe('POST');
    req.flush({
      userId: 2,
      email: 'test@example.com',
      fullName: 'Test User',
      role: 'Mentee',
      token: 'register-token'
    });

    expect(service.getToken()).toBe('register-token');
  });

  it('loads skills from GET /skills', () => {
    service.getSkills().subscribe((skills) => {
      expect(skills.length).toBe(1);
      expect(skills[0].name).toBe('Python');
    });

    const req = httpMock.expectOne(`${environment.apiUrl}/skills`);
    expect(req.request.method).toBe('GET');
    req.flush([{ id: 1, name: 'Python' }]);
  });

  it('does not store a token when login succeeds without a token', () => {
    service.login({ email: 'test@example.com', password: 'Password123!' }).subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}/auth/login`);
    req.flush({ userId: 1, email: 'test@example.com', fullName: 'Test User', token: '' });

    expect(service.getToken()).toBeNull();
  });

  it('does not store a token when login fails', () => {
    service.login({ email: 'test@example.com', password: 'wrong' }).subscribe({ error: () => undefined });

    const req = httpMock.expectOne(`${environment.apiUrl}/auth/login`);
    req.flush({ message: 'Invalid email or password.' }, { status: 401, statusText: 'Unauthorized' });

    expect(service.getToken()).toBeNull();
  });

  it('removes access_token on logout', () => {
    localStorage.setItem('access_token', 'test-token');

    service.logout();

    expect(localStorage.getItem('access_token')).toBeNull();
    expect(service.getToken()).toBeNull();
  });

  it('reports isAuthenticated as false when no token is present', () => {
    expect(service.isAuthenticated()).toBeFalse();
  });

  it('reports isAuthenticated as true when a valid non-expired token is present', () => {
    const validToken = createJwtWithExpiry(Math.floor(Date.now() / 1000) + 3600);
    localStorage.setItem('access_token', validToken);
    expect(service.isAuthenticated()).toBeTrue();
  });

  it('reports isAuthenticated as false and clears storage when the token is expired', () => {
    const expiredToken = createJwtWithExpiry(Math.floor(Date.now() / 1000) - 60);
    localStorage.setItem('access_token', expiredToken);

    expect(service.isAuthenticated()).toBeFalse();
    expect(localStorage.getItem('access_token')).toBeNull();
  });

  it('reports isAuthenticated as false when the token is malformed', () => {
    localStorage.setItem('access_token', 'not-a-jwt');

    expect(service.isAuthenticated()).toBeFalse();
    expect(localStorage.getItem('access_token')).toBeNull();
  });

  it('calls GET /auth/me for getCurrentUser', () => {
    service.getCurrentUser().subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}/auth/me`);
    expect(req.request.method).toBe('GET');
    req.flush({ userId: 1, email: 'test@example.com', fullName: 'Test User' });
  });

  it('clears the token and navigates to /login on handleUnauthorized', () => {
    localStorage.setItem('access_token', 'expired-token');

    service.handleUnauthorized();

    expect(service.getToken()).toBeNull();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });
});