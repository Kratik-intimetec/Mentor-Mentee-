import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { AppConstants } from '../../../../shared/constants/app.constants';
import { MenteeApiService } from '../../services/mentee-api.service';
import { MenteeDashboardComponent } from './mentee-dashboard.component';

describe('MenteeDashboardComponent', () => {
  let fixture: ComponentFixture<MenteeDashboardComponent>;
  let component: MenteeDashboardComponent;
  let menteeApi: jasmine.SpyObj<MenteeApiService>;
  let authService: jasmine.SpyObj<AuthService>;

  beforeEach(async () => {
    menteeApi = jasmine.createSpyObj<MenteeApiService>('MenteeApiService', [
      'getSummary',
      'getRecommendedMentors',
      'getUpcomingSessions',
      'getPendingFeedback',
      'submitSessionFeedback'
    ]);
    authService = jasmine.createSpyObj<AuthService>('AuthService', ['handleUnauthorized']);

    menteeApi.getSummary.and.returnValue(
      of({
        name: 'Yashank Patel',
        role: 'Mentee',
        upcomingSessionCount: 0,
        currentMentorName: null
      })
    );
    menteeApi.getRecommendedMentors.and.returnValue(of([]));
    menteeApi.getUpcomingSessions.and.returnValue(of([]));
    menteeApi.getPendingFeedback.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [MenteeDashboardComponent],
      providers: [
        provideRouter([]),
        { provide: MenteeApiService, useValue: menteeApi },
        { provide: AuthService, useValue: authService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MenteeDashboardComponent);
    component = fixture.componentInstance;
  });

  it('renders empty states independently', () => {
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Welcome back, Yashank!');
    expect(text).toContain('No mentor assigned yet');
    expect(text).toContain('No recommended mentors yet');
    expect(text).toContain('No upcoming sessions');
    expect(text).toContain('Feedback to give');
    expect(text).toContain('No feedback waiting');
    expect(text).toContain('View history');
    const historyLink = fixture.nativeElement.querySelector(
      'a.view-all[href="/mentee/feedback"]'
    ) as HTMLAnchorElement | null;
    expect(historyLink).not.toBeNull();
  });

  it('renders pending feedback list with scroll container', () => {
    menteeApi.getPendingFeedback.and.returnValue(
      of([{ sessionId: 7, otherPersonUserId: 5, otherPersonName: 'Sarah Miller' }])
    );
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Sarah Miller');
    expect(text).toContain('Meeting ID: 7');
    expect(text).toContain('Fill Feedback');
    expect(fixture.nativeElement.querySelector('.feedback-scroll')).not.toBeNull();
  });

  it('opens popup, validates, and removes item on success', () => {
    menteeApi.getPendingFeedback.and.returnValue(
      of([{ sessionId: 7, otherPersonUserId: 5, otherPersonName: 'Sarah Miller' }])
    );
    menteeApi.submitSessionFeedback.and.returnValue(of(void 0));
    fixture.detectChanges();

    component.openFeedbackDialog(component.feedback[0]);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-fill-feedback-dialog .dialog')).not.toBeNull();

    menteeApi.getPendingFeedback.and.returnValue(of([]));
    component.submitFeedback({ rating: 5, comment: 'Excellent' });
    fixture.detectChanges();

    expect(menteeApi.submitSessionFeedback).toHaveBeenCalledWith(7, {
      rating: 5,
      comment: 'Excellent'
    });
    expect(component.feedback).toEqual([]);
    expect(component.feedbackDialogOpen).toBeFalse();
  });

  it('polls pending feedback every 30 seconds', fakeAsync(() => {
    fixture.detectChanges();
    expect(menteeApi.getPendingFeedback).toHaveBeenCalledTimes(1);
    tick(AppConstants.pendingFeedbackPollIntervalMs);
    expect(menteeApi.getPendingFeedback).toHaveBeenCalledTimes(2);
    fixture.destroy();
  }));

  it('does not apply pending-feedback poll results while feedbackSaving is true', fakeAsync(() => {
    menteeApi.getPendingFeedback.and.returnValue(
      of([{ sessionId: 7, otherPersonUserId: 5, otherPersonName: 'Sarah Miller' }])
    );
    fixture.detectChanges();
    expect(component.feedback.length).toBe(1);

    component.feedback = [];
    component.feedbackSaving = true;
    const callsBefore = menteeApi.getPendingFeedback.calls.count();
    tick(AppConstants.pendingFeedbackPollIntervalMs);
    expect(menteeApi.getPendingFeedback.calls.count()).toBe(callsBefore);
    expect(component.feedback.length).toBe(0);
    fixture.destroy();
  }));

  it('ignores a delayed poll that resolves after successful submit', fakeAsync(() => {
    const pending = [
      { sessionId: 7, otherPersonUserId: 5, otherPersonName: 'Sarah Miller' }
    ];
    const delayedPoll$ = new Subject<typeof pending>();
    let pendingCalls = 0;
    menteeApi.getPendingFeedback.and.callFake(() => {
      pendingCalls += 1;
      if (pendingCalls === 1) {
        return of(pending);
      }
      if (pendingCalls === 2) {
        return delayedPoll$.asObservable();
      }
      return of([]);
    });
    menteeApi.submitSessionFeedback.and.returnValue(of(void 0));
    fixture.detectChanges();
    expect(component.feedback.length).toBe(1);

    tick(AppConstants.pendingFeedbackPollIntervalMs);
    expect(pendingCalls).toBe(2);

    component.openFeedbackDialog(component.feedback[0]);
    component.submitFeedback({ rating: 5, comment: 'Excellent' });
    expect(component.feedback).toEqual([]);

    delayedPoll$.next(pending);
    delayedPoll$.complete();
    expect(component.feedback).toEqual([]);
    fixture.destroy();
  }));

  it('View All navigates to My Mentorships', () => {
    fixture.detectChanges();
    const link = fixture.nativeElement.querySelector(
      'a.view-all[href="/mentee/mentorships"], a.view-all'
    ) as HTMLAnchorElement;
    expect(link).not.toBeNull();
    expect(link.getAttribute('href') || link.getAttribute('ng-reflect-router-link')).toContain(
      'mentorships'
    );
  });

  it('shows Your Mentor name from summary', () => {
    menteeApi.getSummary.and.returnValue(
      of({
        name: 'Yashank Patel',
        role: 'Mentee',
        upcomingSessionCount: 1,
        currentMentorName: 'Sarah Miller'
      })
    );
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Sarah Miller');
  });

  it('View All for sessions navigates to Sessions', () => {
    fixture.detectChanges();
    const links = Array.from(
      fixture.nativeElement.querySelectorAll('a.view-all') as NodeListOf<HTMLAnchorElement>
    );
    const sessionsLink = links.find((link) =>
      (link.getAttribute('href') || link.getAttribute('ng-reflect-router-link') || '').includes(
        'sessions'
      )
    );
    expect(sessionsLink).withContext('sessions View All').not.toBeUndefined();
  });

  it('shows Join Meeting only when online and inside the join window', () => {
    menteeApi.getUpcomingSessions.and.returnValue(
      of([
        {
          id: 1,
          title: 'Mentorship Session',
          startsAtUtc: new Date(Date.now() - 60_000).toISOString(),
          durationMinutes: 30,
          mentorName: 'Sarah Miller',
          meetingLink: 'https://meet.example/1',
          meetingType: 'Online'
        },
        {
          id: 2,
          title: 'Future Online',
          startsAtUtc: new Date(Date.now() + 3_600_000).toISOString(),
          durationMinutes: 30,
          mentorName: 'Sarah Miller',
          meetingLink: 'https://meet.example/2',
          meetingType: 'Online'
        },
        {
          id: 3,
          title: 'Offline Session',
          startsAtUtc: new Date(Date.now() - 60_000).toISOString(),
          durationMinutes: 30,
          mentorName: 'Sarah Miller',
          meetingLink: null,
          meetingType: 'Offline'
        }
      ])
    );

    fixture.detectChanges();
    const joins = fixture.nativeElement.querySelectorAll('a.join-btn');
    expect(joins.length).toBe(1);
    expect(joins[0].getAttribute('href')).toBe('https://meet.example/1');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('N/A');
  });

  it('handles 401 by clearing the session', () => {
    menteeApi.getSummary.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 401 }))
    );

    fixture.detectChanges();
    expect(authService.handleUnauthorized).toHaveBeenCalled();
  });

  it('keeps mentor and session sections independent when summary fails', () => {
    menteeApi.getSummary.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 500 }))
    );
    menteeApi.getRecommendedMentors.and.returnValue(
      of([{ userId: 9, name: 'Ada', skills: ['Python'], yearsOfExperience: 6, rating: 3 }])
    );

    fixture.detectChanges();
    expect(component.summaryState).toBe('error');
    expect(component.mentorsState).toBe('ready');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Ada');
  });
});
