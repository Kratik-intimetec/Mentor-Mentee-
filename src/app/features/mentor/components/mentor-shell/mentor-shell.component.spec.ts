import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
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
        skills: ['Python'],
        yearsOfExperience: 8,
        certificates: []
      })
    );

    await TestBed.configureTestingModule({
      imports: [MentorShellComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authService },
        { provide: MentorApiService, useValue: mentorApi }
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

  it('renders disabled notifications bell without a dot', () => {
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector(
      'button.notifications-btn'
    ) as HTMLButtonElement;
    expect(button.disabled).toBeTrue();
    expect(button.getAttribute('aria-label')).toBe('Notifications');
    expect(fixture.nativeElement.querySelector('.notification-dot')).toBeNull();
  });
});
