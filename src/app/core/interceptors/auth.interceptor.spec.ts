import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { createJwtWithExpiry } from '../utils/jwt.utils';
import { AuthService } from '../services/auth.service';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let authService: AuthService;

  beforeEach(() => {
    const router = jasmine.createSpyObj<Router>('Router', ['navigate']);
    router.navigate.and.returnValue(Promise.resolve(true));

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: Router, useValue: router },
        AuthService
      ]
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService);
    localStorage.clear();
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('forwards the request without Authorization when no token is stored', () => {
    http.get('/api/test').subscribe();

    const req = httpMock.expectOne('/api/test');
    expect(req.request.headers.has('Authorization')).toBeFalse();
    req.flush({});
  });

  it('adds Authorization: Bearer <token> when a valid token is stored', () => {
    const token = createJwtWithExpiry(Math.floor(Date.now() / 1000) + 3600);
    localStorage.setItem('access_token', token);

    http.get('/api/test').subscribe();

    const req = httpMock.expectOne('/api/test');
    expect(req.request.headers.get('Authorization')).toBe(`Bearer ${token}`);
    req.flush({});
  });

  it('does not attach Authorization when the stored token is expired', () => {
    const expiredToken = createJwtWithExpiry(Math.floor(Date.now() / 1000) - 60);
    localStorage.setItem('access_token', expiredToken);

    http.get('/api/test').subscribe();

    const req = httpMock.expectOne('/api/test');
    expect(req.request.headers.has('Authorization')).toBeFalse();
    expect(localStorage.getItem('access_token')).toBeNull();
    req.flush({});
  });

  it('calls handleUnauthorized on 401 responses', () => {
    spyOn(authService, 'handleUnauthorized');
    const token = createJwtWithExpiry(Math.floor(Date.now() / 1000) + 3600);
    localStorage.setItem('access_token', token);

    http.get('/api/test').subscribe({ error: () => undefined });

    const req = httpMock.expectOne('/api/test');
    req.flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(authService.handleUnauthorized).toHaveBeenCalled();
  });

  it('does not call handleUnauthorized for 401 on login requests', () => {
    spyOn(authService, 'handleUnauthorized');

    http.post('/api/auth/login', {}).subscribe({ error: () => undefined });

    const req = httpMock.expectOne('/api/auth/login');
    req.flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(authService.handleUnauthorized).not.toHaveBeenCalled();
  });

  it('does not call handleUnauthorized for 401 on register requests', () => {
    spyOn(authService, 'handleUnauthorized');

    http.post('/api/auth/register', {}).subscribe({ error: () => undefined });

    const req = httpMock.expectOne('/api/auth/register');
    req.flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(authService.handleUnauthorized).not.toHaveBeenCalled();
  });
});
