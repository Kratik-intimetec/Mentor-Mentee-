import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { roleGuard } from './role.guard';

describe('roleGuard', () => {
  let authService: jasmine.SpyObj<AuthService>;
  const route = {} as ActivatedRouteSnapshot;
  const state = {} as RouterStateSnapshot;

  beforeEach(() => {
    authService = jasmine.createSpyObj<AuthService>('AuthService', [
      'isAuthenticated',
      'hasQuizSession',
      'getRole',
      'getHomeRoute'
    ]);
    authService.getHomeRoute.and.returnValue('/mentee/dashboard');
    authService.hasQuizSession.and.returnValue(false);

    TestBed.configureTestingModule({
      providers: [{ provide: AuthService, useValue: authService }]
    });
  });

  it('allows Mentor role on mentor routes', () => {
    authService.isAuthenticated.and.returnValue(true);
    authService.getRole.and.returnValue('Mentor');

    const result = TestBed.runInInjectionContext(() => roleGuard('Mentor')(route, state));

    expect(result).toBeTrue();
  });

  it('redirects Mentee away from mentor routes to home', () => {
    authService.isAuthenticated.and.returnValue(true);
    authService.getRole.and.returnValue('Mentee');

    const result = TestBed.runInInjectionContext(() => roleGuard('Mentor')(route, state));

    expect(result instanceof UrlTree).toBeTrue();
    expect((result as UrlTree).toString()).toBe('/mentee/dashboard');
  });

  it('redirects missing auth to login', () => {
    authService.isAuthenticated.and.returnValue(false);

    const result = TestBed.runInInjectionContext(() => roleGuard('Mentor')(route, state));

    expect(result instanceof UrlTree).toBeTrue();
    expect((result as UrlTree).toString()).toBe('/login');
  });

  it('redirects quiz token to signup', () => {
    authService.isAuthenticated.and.returnValue(false);
    authService.hasQuizSession.and.returnValue(true);

    const result = TestBed.runInInjectionContext(() => roleGuard('Mentor')(route, state));

    expect(result instanceof UrlTree).toBeTrue();
    expect((result as UrlTree).toString()).toBe('/signup');
  });
});
