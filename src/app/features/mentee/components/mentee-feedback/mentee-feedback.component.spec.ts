import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { MenteeApiService } from '../../services/mentee-api.service';
import { MenteeFeedbackComponent } from './mentee-feedback.component';

describe('MenteeFeedbackComponent', () => {
  let fixture: ComponentFixture<MenteeFeedbackComponent>;
  let menteeApi: jasmine.SpyObj<MenteeApiService>;
  let authService: jasmine.SpyObj<AuthService>;

  beforeEach(async () => {
    menteeApi = jasmine.createSpyObj<MenteeApiService>('MenteeApiService', ['getFeedbackHistory']);
    authService = jasmine.createSpyObj<AuthService>('AuthService', ['handleUnauthorized']);
    menteeApi.getFeedbackHistory.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [MenteeFeedbackComponent],
      providers: [
        { provide: MenteeApiService, useValue: menteeApi },
        { provide: AuthService, useValue: authService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MenteeFeedbackComponent);
  });

  it('shows empty received-feedback state', () => {
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Feedback History');
    expect(text).toContain('No feedback received yet');
  });

  it('lists received feedback with sender, meeting id, rating and comment', () => {
    menteeApi.getFeedbackHistory.and.returnValue(
      of([
        {
          id: 1,
          sessionId: 7,
          otherPersonName: 'Sarah Miller',
          sessionTopic: 'Kickoff',
          sessionDateUtc: '2026-12-20T10:00:00Z',
          rating: 4,
          comment: 'Helpful',
          submittedAtUtc: '2026-12-21T10:00:00Z'
        }
      ])
    );
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Sarah Miller');
    expect(text).toContain('Meeting ID: 7');
    expect(text).toContain('Kickoff');
    expect(text).toContain('Helpful');
    expect(text).toContain('4/5');
  });

  it('shows error state with retry', () => {
    menteeApi.getFeedbackHistory.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 500 }))
    );
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Could not load this section');
    expect(text).toContain('Retry');
  });

  it('handles 401 by clearing the session', () => {
    menteeApi.getFeedbackHistory.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 401 }))
    );
    fixture.detectChanges();
    expect(authService.handleUnauthorized).toHaveBeenCalled();
  });
});
