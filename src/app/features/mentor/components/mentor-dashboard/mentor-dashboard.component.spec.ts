import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { MentorApiService } from '../../services/mentor-api.service';
import { MentorDashboardComponent } from './mentor-dashboard.component';

describe('MentorDashboardComponent', () => {
  let fixture: ComponentFixture<MentorDashboardComponent>;
  let component: MentorDashboardComponent;
  let mentorApi: jasmine.SpyObj<MentorApiService>;
  let authService: jasmine.SpyObj<AuthService>;

  beforeEach(async () => {
    mentorApi = jasmine.createSpyObj<MentorApiService>('MentorApiService', [
      'getSummary',
      'getUpcomingSessions',
      'getMenteeRequests',
      'getPendingFeedback',
      'acceptMenteeRequest',
      'rejectMenteeRequest'
    ]);
    authService = jasmine.createSpyObj<AuthService>('AuthService', ['handleUnauthorized']);

    mentorApi.getSummary.and.returnValue(
      of({
        name: 'Sarah Miller',
        role: 'Mentor',
        activeMenteeCount: 0,
        sessionsThisWeekCount: 0,
        pendingRequestCount: 0,
        averageRating: null
      })
    );
    mentorApi.getUpcomingSessions.and.returnValue(of([]));
    mentorApi.getMenteeRequests.and.returnValue(of([]));
    mentorApi.getPendingFeedback.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [MentorDashboardComponent],
      providers: [
        { provide: MentorApiService, useValue: mentorApi },
        { provide: AuthService, useValue: authService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MentorDashboardComponent);
    component = fixture.componentInstance;
  });

  it('renders empty states and dash for rating', () => {
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Welcome back, Sarah!');
    expect(text).toContain('No upcoming sessions');
    expect(text).toContain('No pending mentee requests');
    expect(text).toContain('—');
  });

  it('shows Join meeting only when link exists', () => {
    mentorApi.getUpcomingSessions.and.returnValue(
      of([
        {
          id: 1,
          menteeName: 'Yash Gupta',
          startsAtUtc: new Date().toISOString(),
          durationMinutes: 30,
          meetingLink: 'https://meet.example/1'
        },
        {
          id: 2,
          menteeName: 'Ana',
          startsAtUtc: new Date().toISOString(),
          durationMinutes: 30,
          meetingLink: null
        }
      ])
    );
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('a.primary-btn').length).toBe(1);
  });

  it('accept refreshes requests and summary', () => {
    mentorApi.getMenteeRequests.and.returnValue(
      of([{ id: 9, menteeName: 'Neha', requestedSkills: ['Python'] }])
    );
    mentorApi.acceptMenteeRequest.and.returnValue(of(void 0));
    fixture.detectChanges();

    component.acceptRequest(9);

    expect(mentorApi.acceptMenteeRequest).toHaveBeenCalledWith(9);
    expect(mentorApi.getMenteeRequests).toHaveBeenCalledTimes(2);
    expect(mentorApi.getSummary).toHaveBeenCalledTimes(2);
  });

  it('reject refreshes requests and summary', () => {
    mentorApi.getMenteeRequests.and.returnValue(
      of([{ id: 9, menteeName: 'Neha', requestedSkills: ['Python'] }])
    );
    mentorApi.rejectMenteeRequest.and.returnValue(of(void 0));
    fixture.detectChanges();

    component.rejectRequest(9);

    expect(mentorApi.rejectMenteeRequest).toHaveBeenCalledWith(9);
    expect(mentorApi.getMenteeRequests).toHaveBeenCalledTimes(2);
    expect(mentorApi.getSummary).toHaveBeenCalledTimes(2);
  });

  it('renders Accept and Reject for pending requests', () => {
    mentorApi.getMenteeRequests.and.returnValue(
      of([{ id: 9, menteeName: 'Neha', requestedSkills: ['Python'] }])
    );
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Accept');
    expect(text).toContain('Reject');
  });

  it('handles 401 on summary', () => {
    mentorApi.getSummary.and.returnValue(throwError(() => new HttpErrorResponse({ status: 401 })));
    fixture.detectChanges();
    expect(authService.handleUnauthorized).toHaveBeenCalled();
  });
});
