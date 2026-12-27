import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { Observable, interval, of, switchMap } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { AuthService } from '../../../../core/services/auth.service';
import {
  FillFeedbackDialogComponent,
  FillFeedbackSubmitPayload
} from '../../../../shared/components/fill-feedback-dialog/fill-feedback-dialog.component';
import { AppConstants } from '../../../../shared/constants/app.constants';
import { MentorUiConstants } from '../../../../shared/constants/mentor-ui.constants';
import { getInitials } from '../../../../shared/utils/initials';
import {
  canJoinOnlineSession,
  isOnlineMeeting
} from '../../../../shared/utils/join-window';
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
  imports: [RouterLink, FillFeedbackDialogComponent],
  templateUrl: './mentor-dashboard.component.html',
  styleUrl: './mentor-dashboard.component.css'
})
export class MentorDashboardComponent implements OnInit {
  private readonly mentorApi = inject(MentorApiService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);

  readonly ui = MentorUiConstants;
  readonly getInitials = getInitials;
  readonly formatSessionLocal = formatSessionLocal;
  readonly isOnlineMeeting = isOnlineMeeting;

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
  requestActionError = '';
  feedbackError = '';
  processingRequestId: number | null = null;
  /** Ticked so Join enablement re-evaluates without a full reload. */
  nowMs = Date.now();

  feedbackDialogOpen = false;
  feedbackDialogItem: MentorPendingFeedback | null = null;
  feedbackSaving = false;
  feedbackSubmitError = '';
  feedbackSuccessMessage = '';
  /** Bumped to ignore in-flight pending-feedback responses after submit. */
  private feedbackLoadGeneration = 0;

  ngOnInit(): void {
    this.loadSummary();
    this.loadSessions();
    this.loadRequests();
    this.loadFeedback();
    interval(AppConstants.joinWindowRefreshIntervalMs)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.nowMs = Date.now();
      });
    interval(AppConstants.pendingFeedbackPollIntervalMs)
      .pipe(
        switchMap(() => this.fetchPendingFeedback(true)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((result) => this.applyPendingFeedback(result));
  }

  canJoin(session: MentorUpcomingSession): boolean {
    return canJoinOnlineSession(
      session.meetingType,
      session.meetingLink,
      session.startsAtUtc,
      session.durationMinutes,
      this.nowMs
    );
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
          this.nowMs = Date.now();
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

  loadFeedback(silent = false): void {
    this.fetchPendingFeedback(silent)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((result) => this.applyPendingFeedback(result));
  }

  openFeedbackDialog(item: MentorPendingFeedback): void {
    this.feedbackDialogItem = item;
    this.feedbackSubmitError = '';
    this.feedbackSuccessMessage = '';
    this.feedbackSaving = false;
    this.feedbackDialogOpen = true;
  }

  closeFeedbackDialog(): void {
    if (this.feedbackSaving) {
      return;
    }
    this.feedbackDialogOpen = false;
    this.feedbackDialogItem = null;
    this.feedbackSubmitError = '';
  }

  submitFeedback(payload: FillFeedbackSubmitPayload): void {
    const item = this.feedbackDialogItem;
    if (!item || this.feedbackSaving) {
      return;
    }

    this.invalidatePendingFeedbackLoads();
    this.feedbackSaving = true;
    this.feedbackSubmitError = '';
    this.mentorApi
      .submitSessionFeedback(item.sessionId, {
        menteeId: item.otherPersonUserId,
        rating: payload.rating,
        comment: payload.comment
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.feedback = this.feedback.filter(
            (entry) =>
              !(
                entry.sessionId === item.sessionId &&
                entry.otherPersonUserId === item.otherPersonUserId
              )
          );
          this.feedbackDialogOpen = false;
          this.feedbackDialogItem = null;
          this.feedbackSuccessMessage = this.ui.feedbackSubmitSuccess;
          this.feedbackSaving = false;
          this.loadFeedback(true);
        },
        error: (error: HttpErrorResponse) => {
          this.feedbackSaving = false;
          if (error.status === 401) {
            this.authService.handleUnauthorized();
            return;
          }
          const body = error.error as { message?: string } | undefined;
          this.feedbackSubmitError = body?.message ?? this.ui.feedbackSubmitFailed;
        }
      });
  }

  private invalidatePendingFeedbackLoads(): void {
    this.feedbackLoadGeneration += 1;
  }

  private fetchPendingFeedback(
    silent: boolean
  ): Observable<{ feedback: MentorPendingFeedback[]; generation: number } | null> {
    if (this.feedbackSaving) {
      return of(null);
    }
    if (!silent) {
      this.feedbackState = 'loading';
      this.feedbackError = '';
    }
    const generation = this.feedbackLoadGeneration;
    return this.mentorApi.getPendingFeedback().pipe(
      map((feedback) => ({ feedback, generation })),
      catchError((error: HttpErrorResponse) => {
        if (error.status === 401 || error.status === 403) {
          this.authService.handleUnauthorized();
        } else if (!silent || this.feedbackState !== 'ready') {
          this.handleError(error, 'feedback');
        }
        return of(null);
      })
    );
  }

  private applyPendingFeedback(
    result: { feedback: MentorPendingFeedback[]; generation: number } | null
  ): void {
    if (
      result == null ||
      result.generation !== this.feedbackLoadGeneration ||
      this.feedbackSaving
    ) {
      return;
    }
    this.feedback = result.feedback;
    this.feedbackState = 'ready';
  }

  rescheduleSession(sessionId: number): void {
    void this.router.navigate(['/mentor/sessions'], {
      queryParams: { reschedule: sessionId }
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
          this.requestActionError = '';
          this.loadRequests();
          this.loadSummary();
        },
        error: (error: HttpErrorResponse) => {
          this.processingRequestId = null;
          if (error.status === 401 || error.status === 403) {
            this.authService.handleUnauthorized();
            return;
          }
          this.requestActionError = this.ui.requestActionFailed;
          this.requestsState = 'ready';
        }
      });
  }

  firstName(fullName: string | null | undefined): string {
    if (!fullName) {
      return '';
    }
    return fullName.trim().split(/\s+/)[0] ?? '';
  }

  skillsLabel(skills: string[]): string {
    return skills.join(', ');
  }

  trackFeedbackItem(item: MentorPendingFeedback): string {
    return `${item.sessionId}-${item.otherPersonUserId}`;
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
