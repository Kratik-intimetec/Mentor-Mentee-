import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { UserProfile } from '../../../../core/models/user-profile';
import { DashboardComponent } from './dashboard.component';

describe('DashboardComponent', () => {
  let component: DashboardComponent;
  let fixture: ComponentFixture<DashboardComponent>;
  let authService: jasmine.SpyObj<AuthService>;
  let router: jasmine.SpyObj<Router>;

  const profile: UserProfile = {
    userId: 1,
    email: 'demo@mentormentee.com',
    fullName: 'Demo User'
  };

  beforeEach(async () => {
    authService = jasmine.createSpyObj<AuthService>('AuthService', [
      'getCurrentUser',
      'logout',
      'handleUnauthorized'
    ]);
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);
    router.navigate.and.returnValue(Promise.resolve(true));

    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: Router, useValue: router }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(DashboardComponent);
    component = fixture.componentInstance;
  });

  it('shows welcome text with fullName and email when /auth/me succeeds', () => {
    authService.getCurrentUser.and.returnValue(of(profile));

    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('Demo User');
    expect(element.textContent).toContain('demo@mentormentee.com');
    expect(authService.handleUnauthorized).not.toHaveBeenCalled();
  });

  it('clears session and sends the user to /login when /auth/me returns 401', () => {
    authService.getCurrentUser.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 401, statusText: 'Unauthorized' }))
    );

    fixture.detectChanges();

    expect(authService.handleUnauthorized).toHaveBeenCalled();
    expect(component.errorMessage).toBe('');
  });

  it('removes the token and navigates to /login on logout', () => {
    authService.getCurrentUser.and.returnValue(of(profile));
    fixture.detectChanges();

    const logoutButton = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    logoutButton.click();

    expect(authService.logout).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });
});