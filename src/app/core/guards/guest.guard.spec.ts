import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { guestGuard } from './guest.guard';

describe('guestGuard', () => {
  let authService: jasmine.SpyObj<AuthService>;

  const route = {} as ActivatedRouteSnapshot;
  const state = {} as RouterStateSnapshot;

  beforeEach(() => {
    authService = jasmine.createSpyObj<AuthService>('AuthService', [
      'isAuthenticated',
      'hasQuizSession',
      'getHomeRoute'
    ]);
    authService.getHomeRoute.and.returnValue('/mentee/dashboard');
    authService.hasQuizSession.and.returnValue(false);

    TestBed.configureTestingModule({
      providers: [{ provide: AuthService, useValue: authService }]
    });
  });

  it('returns true when no token is present so /login can activate', () => {
    authService.isAuthenticated.and.returnValue(false);

    const result = TestBed.runInInjectionContext(() => guestGuard(route, state));

    expect(result).toBeTrue();
  });

  it('returns a UrlTree to the role home route when an access token is present', () => {
    authService.isAuthenticated.and.returnValue(true);

    const result = TestBed.runInInjectionContext(() => guestGuard(route, state));

    expect(result instanceof UrlTree).toBeTrue();
    expect((result as UrlTree).toString()).toBe('/mentee/dashboard');
  });

  it('returns a UrlTree to /signup when a quiz token is present', () => {
    authService.isAuthenticated.and.returnValue(false);
    authService.hasQuizSession.and.returnValue(true);

    const result = TestBed.runInInjectionContext(() => guestGuard(route, state));

    expect(result instanceof UrlTree).toBeTrue();
    expect((result as UrlTree).toString()).toBe('/signup');
  });
});
