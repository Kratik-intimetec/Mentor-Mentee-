import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { MentorApiService } from '../../services/mentor-api.service';
import { MentorFeedbackComponent } from './mentor-feedback.component';

describe('MentorFeedbackComponent', () => {
  let fixture: ComponentFixture<MentorFeedbackComponent>;
  let mentorApi: jasmine.SpyObj<MentorApiService>;
  let authService: jasmine.SpyObj<AuthService>;

  beforeEach(async () => {
    mentorApi = jasmine.createSpyObj<MentorApiService>('MentorApiService', ['getFeedbackHistory']);
    authService = jasmine.createSpyObj<AuthService>('AuthService', ['handleUnauthorized']);
    mentorApi.getFeedbackHistory.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [MentorFeedbackComponent],
      providers: [
        { provide: MentorApiService, useValue: mentorApi },
        { provide: AuthService, useValue: authService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MentorFeedbackComponent);
  });

  it('shows empty received-feedback state', () => {
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Feedback History');
    expect(text).toContain('No feedback received yet');
  });

  it('lists received feedback with sender, meeting id, rating and comment', () => {
    mentorApi.getFeedbackHistory.and.returnValue(
      of([
        {
          id: 1,
          sessionId: 42,
          otherPersonName: 'Yash Gupta',
          sessionTopic: 'Career chat',
          sessionDateUtc: '2026-12-20T10:00:00Z',
          rating: 5,
          comment: 'Great session',
          submittedAtUtc: '2026-12-21T10:00:00Z'
        }
      ])
    );
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Yash Gupta');
    expect(text).toContain('Meeting ID: 42');
    expect(text).toContain('Career chat');
    expect(text).toContain('Great session');
    expect(text).toContain('5/5');
  });

  it('shows error state with retry', () => {
    mentorApi.getFeedbackHistory.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 500 }))
    );
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Could not load this section');
    expect(text).toContain('Retry');
  });

  it('handles 401 by clearing the session', () => {
    mentorApi.getFeedbackHistory.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 401 }))
    );
    fixture.detectChanges();
    expect(authService.handleUnauthorized).toHaveBeenCalled();
  });
});
