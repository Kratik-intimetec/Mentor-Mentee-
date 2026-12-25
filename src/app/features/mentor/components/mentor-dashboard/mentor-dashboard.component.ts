import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { MentorUiConstants } from '../../../../shared/constants/mentor-ui.constants';
import { getInitials } from '../../../../shared/utils/initials';
import { formatSessionLocal } from '../../../../shared/utils/local-time';
import {
  MentorDashboardSummary,
  MentorMenteeRequest,
  MentorPendingFeedback,
  MentorUpcomingSession
} from '../../models/mentor-dashboard';
import { MentorApiService } from '../../services/mentor-api.service';

type SectionState = 'loading' | 'ready' | 'error';

@Component({
  selector: 'app-mentor-dashboard',
  standalone: true,
  templateUrl: './mentor-dashboard.component.html',
  styleUrl: './mentor-dashboard.component.css'
})
export class MentorDashboardComponent implements OnInit {
  private readonly mentorApi = inject(MentorApiService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly ui = MentorUiConstants;
  readonly getInitials = getInitials;
  readonly formatSessionLocal = formatSessionLocal;

  summaryState: SectionState = 'loading';
  sessionsState: SectionState = 'loading';
  requestsState: SectionState = 'loading';
  feedbackState: SectionState = 'loading';

  summary: MentorDashboardSummary | null = null;
  sessions: MentorUpcomingSession[] = [];
  requests: MentorMenteeRequest[] = [];
  feedback: MentorPendingFeedback[] = [];

  summaryError = '';
  sessionsError = '';
  requestsError = '';
  feedbackError = '';
  processingRequestId: number | null = null;

  ngOnInit(): void {
    this.loadSummary();
    this.loadSessions();
    this.loadRequests();
    this.loadFeedback();
  }

  loadSummary(): void {
    this.summaryState = 'loading';
    this.summaryError = '';
    this.mentorApi
      .getSummary()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (summary) => {
          this.summary = summary;
          this.summaryState = 'ready';
        },
        error: (error: HttpErrorResponse) => this.handleError(error, 'summary')
      });
  }

  loadSessions(): void {
    this.sessionsState = 'loading';
    this.sessionsError = '';
    this.mentorApi
      .getUpcomingSessions()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (sessions) => {
          this.sessions = sessions;
          this.sessionsState = 'ready';
        },
        error: (error: HttpErrorResponse) => this.handleError(error, 'sessions')
      });
  }

  loadRequests(): void {
    this.requestsState = 'loading';
    this.requestsError = '';
    this.mentorApi
      .getMenteeRequests()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (requests) => {
          this.requests = requests;
          this.requestsState = 'ready';
        },
        error: (error: HttpErrorResponse) => this.handleError(error, 'requests')
      });
  }

  loadFeedback(): void {
    this.feedbackState = 'loading';
    this.feedbackError = '';
    this.mentorApi
      .getPendingFeedback()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (feedback) => {
          this.feedback = feedback;
          this.feedbackState = 'ready';
        },
        error: (error: HttpErrorResponse) => this.handleError(error, 'feedback')
      });
  }

  acceptRequest(requestId: number): void {
    this.processRequest(requestId, () => this.mentorApi.acceptMenteeRequest(requestId));
  }

  rejectRequest(requestId: number): void {
    this.processRequest(requestId, () => this.mentorApi.rejectMenteeRequest(requestId));
  }

  private processRequest(requestId: number, action: () => Observable<void>): void {
    if (this.processingRequestId != null) {
      return;
    }

    this.processingRequestId = requestId;
    action()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.processingRequestId = null;
          this.loadRequests();
          this.loadSummary();
        },
        error: (error: HttpErrorResponse) => {
          this.processingRequestId = null;
          if (error.status === 401 || error.status === 403) {
            this.authService.handleUnauthorized();
            return;
          }
          this.requestsError = this.ui.loadFailed;
          this.requestsState = 'error';
        }
      });
  }

  firstName(fullName: string | null | undefined): string {
    if (!fullName) {
      return '';
    }
    return fullName.trim().split(/\s+/)[0] ?? '';
  }

  formatFeedbackDate(startsAtUtc: string): string {
    const date = new Date(startsAtUtc);
    if (Number.isNaN(date.getTime())) {
      return '';
    }
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric'
    }).format(date);
  }

  skillsLabel(skills: string[]): string {
    return skills.join(', ');
  }

  private handleError(
    error: HttpErrorResponse,
    section: 'summary' | 'sessions' | 'requests' | 'feedback'
  ): void {
    if (error.status === 401 || error.status === 403) {
      this.authService.handleUnauthorized();
      return;
    }

    if (section === 'summary') {
      this.summaryState = 'error';
      this.summaryError = this.ui.loadFailed;
    } else if (section === 'sessions') {
      this.sessionsState = 'error';
      this.sessionsError = this.ui.loadFailed;
    } else if (section === 'requests') {
      this.requestsState = 'error';
      this.requestsError = this.ui.loadFailed;
    } else {
      this.feedbackState = 'error';
      this.feedbackError = this.ui.loadFailed;
    }
  }
}
