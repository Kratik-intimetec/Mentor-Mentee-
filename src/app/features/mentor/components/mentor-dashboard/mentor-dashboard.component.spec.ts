import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { AppConstants } from '../../../../shared/constants/app.constants';
import { MentorApiService } from '../../services/mentor-api.service';
import { MentorDashboardComponent } from './mentor-dashboard.component';

describe('MentorDashboardComponent', () => {
  let fixture: ComponentFixture<MentorDashboardComponent>;
  let component: MentorDashboardComponent;
  let mentorApi: jasmine.SpyObj<MentorApiService>;
  let authService: jasmine.SpyObj<AuthService>;
  let router: Router;

  beforeEach(async () => {
    mentorApi = jasmine.createSpyObj<MentorApiService>('MentorApiService', [
      'getSummary',
      'getUpcomingSessions',
      'getMenteeRequests',
      'getPendingFeedback',
      'submitSessionFeedback',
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
        averageRating: 3
      })
    );
    mentorApi.getUpcomingSessions.and.returnValue(of([]));
    mentorApi.getMenteeRequests.and.returnValue(of([]));
    mentorApi.getPendingFeedback.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [MentorDashboardComponent],
      providers: [
        provideRouter([]),
        { provide: MentorApiService, useValue: mentorApi },
        { provide: AuthService, useValue: authService }
      ]
    }).compileComponents();

    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);

    fixture = TestBed.createComponent(MentorDashboardComponent);
    component = fixture.componentInstance;
  });

  it('renders empty states and average rating with a star', () => {
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Welcome back, Sarah!');
    expect(text).toContain('No upcoming sessions');
    expect(text).toContain('No pending mentee requests');
    expect(text).toContain('3');
    expect(text).toContain('★');
  });

  it('enables Join only inside the session window and always offers Reschedule', () => {
    mentorApi.getUpcomingSessions.and.returnValue(
      of([
        {
          id: 1,
          topic: 'Career chat',
          menteeName: 'Yash Gupta',
          startsAtUtc: new Date().toISOString(),
          durationMinutes: 30,
          meetingType: 'Online',
          meetingLink: 'https://meet.example/1'
        },
        {
          id: 2,
          topic: 'Code review',
          menteeName: 'Ana',
          startsAtUtc: new Date(Date.now() + 60 * 60_000).toISOString(),
          durationMinutes: 30,
          meetingType: 'Online',
          meetingLink: 'https://meet.example/2'
        }
      ])
    );
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('a.primary-btn').length).toBe(1);
    expect(fixture.nativeElement.querySelectorAll('button.primary-btn:disabled').length).toBe(1);
    expect(fixture.nativeElement.querySelectorAll('button.outline-btn').length).toBe(2);
  });

  it('navigates to sessions reschedule when Reschedule is clicked', () => {
    fixture.detectChanges();
    component.rescheduleSession(42);
    expect(router.navigate).toHaveBeenCalledWith(['/mentor/sessions'], {
      queryParams: { reschedule: 42 }
    });
  });

  it('links View history to mentor feedback page', () => {
    fixture.detectChanges();
    const historyLink = fixture.nativeElement.querySelector(
      'a.view-all[href="/mentor/feedback"]'
    ) as HTMLAnchorElement | null;
    expect(historyLink).not.toBeNull();
    expect(historyLink?.textContent).toContain('View history');
  });

  it('renders pending feedback with meeting id and fill button', () => {
    mentorApi.getPendingFeedback.and.returnValue(
      of([
        { sessionId: 11, otherPersonUserId: 20, otherPersonName: 'Yash Gupta' },
        { sessionId: 12, otherPersonUserId: 21, otherPersonName: 'Neha Kapoor' }
      ])
    );
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Yash Gupta');
    expect(text).toContain('Meeting ID: 11');
    expect(text).toContain('Fill Feedback');
    const scroll = fixture.nativeElement.querySelector('.feedback-scroll') as HTMLElement | null;
    expect(scroll).not.toBeNull();
    expect(getComputedStyle(scroll!).maxHeight).not.toBe('none');
  });

  it('opens popup and removes item after successful submit', () => {
    mentorApi.getPendingFeedback.and.returnValue(
      of([{ sessionId: 11, otherPersonUserId: 20, otherPersonName: 'Yash Gupta' }])
    );
    mentorApi.submitSessionFeedback.and.returnValue(of(void 0));
    fixture.detectChanges();

    component.openFeedbackDialog(component.feedback[0]);
    fixture.detectChanges();
    expect(component.feedbackDialogOpen).toBeTrue();

    mentorApi.getPendingFeedback.and.returnValue(of([]));
    component.submitFeedback({ rating: 4, comment: 'Good' });
    fixture.detectChanges();

    expect(mentorApi.submitSessionFeedback).toHaveBeenCalledWith(11, {
      menteeId: 20,
      rating: 4,
      comment: 'Good'
    });
    expect(component.feedback).toEqual([]);
    expect(component.feedbackDialogOpen).toBeFalse();
    expect(component.feedbackSuccessMessage).toContain('submitted');
  });

  it('keeps popup open with error on submit failure', () => {
    mentorApi.getPendingFeedback.and.returnValue(
      of([{ sessionId: 11, otherPersonUserId: 20, otherPersonName: 'Yash Gupta' }])
    );
    mentorApi.submitSessionFeedback.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 409, error: { message: 'Already submitted' } }))
    );
    fixture.detectChanges();

    component.openFeedbackDialog(component.feedback[0]);
    component.submitFeedback({ rating: 4, comment: 'Good' });
    fixture.detectChanges();

    expect(component.feedbackDialogOpen).toBeTrue();
    expect(component.feedbackSubmitError).toBe('Already submitted');
    expect(component.feedback.length).toBe(1);
  });

  it('polls pending feedback every 30 seconds', fakeAsync(() => {
    fixture.detectChanges();
    expect(mentorApi.getPendingFeedback).toHaveBeenCalledTimes(1);
    tick(AppConstants.pendingFeedbackPollIntervalMs);
    expect(mentorApi.getPendingFeedback).toHaveBeenCalledTimes(2);
    fixture.destroy();
  }));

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

  it('keeps request list visible when accept fails', () => {
    mentorApi.getMenteeRequests.and.returnValue(
      of([
        { id: 9, menteeName: 'Neha', requestedSkills: ['Python'] },
        { id: 10, menteeName: 'Raj', requestedSkills: ['Java'] }
      ])
    );
    mentorApi.acceptMenteeRequest.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 500 }))
    );
    fixture.detectChanges();

    component.acceptRequest(9);
    fixture.detectChanges();

    expect(component.requestsState).toBe('ready');
    expect(component.requestActionError).toBeTruthy();
    expect(component.requests.length).toBe(2);
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Neha');
    expect(text).toContain('Raj');
  });

  it('does not apply pending-feedback poll results while feedbackSaving is true', fakeAsync(() => {
    const pending = [
      {
        sessionId: 1,
        otherPersonUserId: 20,
        otherPersonName: 'Neha',
        sessionTopic: 'Kickoff',
        sessionDateUtc: '2026-12-20T10:00:00Z'
      }
    ];
    mentorApi.getPendingFeedback.and.returnValue(of(pending));
    fixture.detectChanges();
    expect(component.feedback.length).toBe(1);

    component.feedback = [];
    component.feedbackSaving = true;
    const callsBefore = mentorApi.getPendingFeedback.calls.count();
    tick(AppConstants.pendingFeedbackPollIntervalMs);
    expect(mentorApi.getPendingFeedback.calls.count()).toBe(callsBefore);
    expect(component.feedback.length).toBe(0);
    fixture.destroy();
  }));

  it('ignores a delayed poll that resolves after successful submit', fakeAsync(() => {
    const pending = [
      { sessionId: 11, otherPersonUserId: 20, otherPersonName: 'Yash Gupta' }
    ];
    const delayedPoll$ = new Subject<typeof pending>();
    let pendingCalls = 0;
    mentorApi.getPendingFeedback.and.callFake(() => {
      pendingCalls += 1;
      if (pendingCalls === 1) {
        return of(pending);
      }
      if (pendingCalls === 2) {
        return delayedPoll$.asObservable();
      }
      return of([]);
    });
    mentorApi.submitSessionFeedback.and.returnValue(of(void 0));
    fixture.detectChanges();
    expect(component.feedback.length).toBe(1);

    tick(AppConstants.pendingFeedbackPollIntervalMs);
    expect(pendingCalls).toBe(2);

    component.openFeedbackDialog(component.feedback[0]);
    component.submitFeedback({ rating: 4, comment: 'Good' });
    expect(component.feedback).toEqual([]);

    delayedPoll$.next(pending);
    delayedPoll$.complete();
    expect(component.feedback).toEqual([]);
    fixture.destroy();
  }));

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
