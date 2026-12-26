import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { NotificationsApiService } from '../../../../core/services/notifications-api.service';
import { MentorApiService } from '../../services/mentor-api.service';
import { MentorShellComponent } from './mentor-shell.component';

describe('MentorShellComponent', () => {
  let fixture: ComponentFixture<MentorShellComponent>;
  let authService: jasmine.SpyObj<AuthService>;
  let router: Router;

  beforeEach(async () => {
    authService = jasmine.createSpyObj<AuthService>('AuthService', ['logout', 'getRole']);
    authService.getRole.and.returnValue('Mentor');
    const mentorApi = jasmine.createSpyObj<MentorApiService>('MentorApiService', ['getProfile']);
    mentorApi.getProfile.and.returnValue(
      of({
        userId: 1,
        name: 'Sarah Miller',
        email: 'sarah@example.com',
        contactNumber: '9876543210',
        skills: ['Python'],
        yearsOfExperience: 8,
        certificates: []
      })
    );
    const notificationsApi = jasmine.createSpyObj<NotificationsApiService>(
      'NotificationsApiService',
      ['getNotifications', 'markAllRead']
    );
    notificationsApi.getNotifications.and.returnValue(of([]));
    notificationsApi.markAllRead.and.returnValue(of(void 0));

    await TestBed.configureTestingModule({
      imports: [MentorShellComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authService },
        { provide: MentorApiService, useValue: mentorApi },
        { provide: NotificationsApiService, useValue: notificationsApi }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MentorShellComponent);
    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.returnValue(Promise.resolve(true));
  });

  it('logs out and navigates to login', () => {
    fixture.detectChanges();
    fixture.componentInstance.logout();
    expect(authService.logout).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });

  it('renders an enabled notifications bell', () => {
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector(
      'button.notifications-btn'
    ) as HTMLButtonElement;
    expect(button.disabled).toBeFalse();
    expect(button.getAttribute('aria-label')).toBe('Notifications');
  });

  it('enables My mentees navigation', () => {
    fixture.detectChanges();
    const links = Array.from(
      fixture.nativeElement.querySelectorAll('a.nav-item') as NodeListOf<HTMLAnchorElement>
    );
    const menteesLink = links.find((item) => (item.textContent ?? '').includes('My mentees'));
    expect(menteesLink).toBeTruthy();
    expect(menteesLink?.classList.contains('disabled')).toBeFalse();
  });

  it('enables Sessions navigation', () => {
    fixture.detectChanges();
    const links = Array.from(
      fixture.nativeElement.querySelectorAll('a.nav-item') as NodeListOf<HTMLAnchorElement>
    );
    const sessionsLink = links.find((item) => (item.textContent ?? '').includes('Sessions'));
    expect(sessionsLink).toBeTruthy();
    expect(sessionsLink?.classList.contains('disabled')).toBeFalse();
  });

  it('enables Feedback navigation', () => {
    fixture.detectChanges();
    const links = Array.from(
      fixture.nativeElement.querySelectorAll('a.nav-item') as NodeListOf<HTMLAnchorElement>
    );
    const feedbackLink = links.find((item) => (item.textContent ?? '').includes('Feedback'));
    expect(feedbackLink).toBeTruthy();
    expect(feedbackLink?.getAttribute('href') || '').toContain('/mentor/feedback');
  });
});
