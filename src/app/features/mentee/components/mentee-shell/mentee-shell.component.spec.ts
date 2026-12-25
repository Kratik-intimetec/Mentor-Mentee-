import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { MenteeApiService } from '../../services/mentee-api.service';
import { MenteeShellComponent } from './mentee-shell.component';

describe('MenteeShellComponent', () => {
  let fixture: ComponentFixture<MenteeShellComponent>;
  let authService: jasmine.SpyObj<AuthService>;
  let router: Router;

  beforeEach(async () => {
    authService = jasmine.createSpyObj<AuthService>('AuthService', ['logout', 'getRole']);
    authService.getRole.and.returnValue('Mentee');
    const menteeApi = jasmine.createSpyObj<MenteeApiService>('MenteeApiService', ['getProfile']);
    menteeApi.getProfile.and.returnValue(
      of({
        userId: 1,
        name: 'Yash Mentee',
        email: 'yash@example.com',
        skills: [{ id: 1, name: 'Python' }]
      })
    );

    await TestBed.configureTestingModule({
      imports: [MenteeShellComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authService },
        { provide: MenteeApiService, useValue: menteeApi }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MenteeShellComponent);
    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.returnValue(Promise.resolve(true));
  });

  it('logs out and navigates to login', () => {
    fixture.detectChanges();
    fixture.componentInstance.logout();
    expect(authService.logout).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });

  it('shows initials for the mentee name', () => {
    fixture.detectChanges();
    expect(fixture.componentInstance.initials).toBe('YM');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Yash Mentee');
  });

  it('renders a disabled notifications bell without an unread dot', () => {
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector(
      'button.notifications-btn'
    ) as HTMLButtonElement;

    expect(button).withContext('notifications button').not.toBeNull();
    expect(button.disabled).toBeTrue();
    expect(button.getAttribute('aria-label')).toBe('Notifications');
    expect(fixture.nativeElement.querySelector('.notification-dot')).toBeNull();
  });
});
