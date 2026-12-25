import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { NotificationsApiService } from '../../../../core/services/notifications-api.service';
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
        contactNumber: '9876543210',
        skills: [{ id: 1, name: 'Python' }]
      })
    );
    const notificationsApi = jasmine.createSpyObj<NotificationsApiService>(
      'NotificationsApiService',
      ['getNotifications', 'markAllRead']
    );
    notificationsApi.getNotifications.and.returnValue(of([]));
    notificationsApi.markAllRead.and.returnValue(of(void 0));

    await TestBed.configureTestingModule({
      imports: [MenteeShellComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authService },
        { provide: MenteeApiService, useValue: menteeApi },
        { provide: NotificationsApiService, useValue: notificationsApi }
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

  it('renders an enabled notifications bell', () => {
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector(
      'button.notifications-btn'
    ) as HTMLButtonElement;

    expect(button).withContext('notifications button').not.toBeNull();
    expect(button.disabled).toBeFalse();
    expect(button.getAttribute('aria-label')).toBe('Notifications');
  });
});
