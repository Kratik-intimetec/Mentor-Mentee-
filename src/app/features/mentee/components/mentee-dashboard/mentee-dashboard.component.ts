import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Observable, interval, of, switchMap } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { AuthService } from '../../../../core/services/auth.service';
import {
  FillFeedbackDialogComponent,
  FillFeedbackSubmitPayload
} from '../../../../shared/components/fill-feedback-dialog/fill-feedback-dialog.component';
import { AppConstants } from '../../../../shared/constants/app.constants';
import { MenteeUiConstants } from '../../../../shared/constants/mentee-ui.constants';
import { getInitials } from '../../../../shared/utils/initials';
import {
  canJoinOnlineSession,
  isOnlineMeeting
} from '../../../../shared/utils/join-window';
import { formatSessionLocal } from '../../../../shared/utils/local-time';
import {
  MenteeDashboardSummary,
  MenteePendingFeedback,
  RecommendedMentor,
  UpcomingSession
} from '../../models/mentee-dashboard';
import { MenteeApiService } from '../../services/mentee-api.service';

type SectionState = 'loading' | 'ready' | 'error';

@Component({
  selector: 'app-mentee-dashboard',
  standalone: true,
  imports: [RouterLink, FillFeedbackDialogComponent],
  templateUrl: './mentee-dashboard.component.html',
  styleUrl: './mentee-dashboard.component.css'
})
export class MenteeDashboardComponent implements OnInit {
  private readonly menteeApi = inject(MenteeApiService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly ui = MenteeUiConstants;
  readonly getInitials = getInitials;
  readonly formatSessionLocal = formatSessionLocal;
  readonly isOnlineMeeting = isOnlineMeeting;

  summaryState: SectionState = 'loading';
  mentorsState: SectionState = 'loading';
  sessionsState: SectionState = 'loading';
  feedbackState: SectionState = 'loading';

  summary: MenteeDashboardSummary | null = null;
  mentors: RecommendedMentor[] = [];
  sessions: UpcomingSession[] = [];
  feedback: MenteePendingFeedback[] = [];

  summaryError = '';
  mentorsError = '';
  sessionsError = '';
  feedbackError = '';
  /** Ticked so Join enablement re-evaluates without a full reload. */
  nowMs = Date.now();

  feedbackDialogOpen = false;
  feedbackDialogItem: MenteePendingFeedback | null = null;
  feedbackSaving = false;
  feedbackSubmitError = '';
  feedbackSuccessMessage = '';
  /** Bumped to ignore in-flight pending-feedback responses after submit. */
  private feedbackLoadGeneration = 0;

  ngOnInit(): void {
    this.loadSummary();
    this.loadMentors();
    this.loadSessions();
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

  canJoin(session: UpcomingSession): boolean {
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
    this.menteeApi
      .getSummary()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (summary) => {
          this.summary = summary;
          this.summaryState = 'ready';
        },
        error: (error: HttpErrorResponse) => this.handleSectionError(error, 'summary')
      });
  }

  loadMentors(): void {
    this.mentorsState = 'loading';
    this.mentorsError = '';
    this.menteeApi
      .getRecommendedMentors()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (mentors) => {
          this.mentors = mentors;
          this.mentorsState = 'ready';
        },
        error: (error: HttpErrorResponse) => this.handleSectionError(error, 'mentors')
      });
  }

  loadSessions(): void {
    this.sessionsState = 'loading';
    this.sessionsError = '';
    this.menteeApi
      .getUpcomingSessions()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (sessions) => {
          this.sessions = sessions;
          this.nowMs = Date.now();
          this.sessionsState = 'ready';
        },
        error: (error: HttpErrorResponse) => this.handleSectionError(error, 'sessions')
      });
  }

  loadFeedback(silent = false): void {
    this.fetchPendingFeedback(silent)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((result) => this.applyPendingFeedback(result));
  }

  openFeedbackDialog(item: MenteePendingFeedback): void {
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
    this.menteeApi
      .submitSessionFeedback(item.sessionId, {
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
  ): Observable<{ feedback: MenteePendingFeedback[]; generation: number } | null> {
    if (this.feedbackSaving) {
      return of(null);
    }
    if (!silent) {
      this.feedbackState = 'loading';
      this.feedbackError = '';
    }
    const generation = this.feedbackLoadGeneration;
    return this.menteeApi.getPendingFeedback().pipe(
      map((feedback) => ({ feedback, generation })),
      catchError((error: HttpErrorResponse) => {
        if (error.status === 401 || error.status === 403) {
          this.authService.handleUnauthorized();
        } else if (!silent || this.feedbackState !== 'ready') {
          this.handleSectionError(error, 'feedback');
        }
        return of(null);
      })
    );
  }

  private applyPendingFeedback(
    result: { feedback: MenteePendingFeedback[]; generation: number } | null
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

  mentorMeta(mentor: RecommendedMentor): string {
    const skills = mentor.skills.join(' • ');
    const experience =
      mentor.yearsOfExperience == null
        ? ''
        : ` • ${mentor.yearsOfExperience}+ ${this.ui.yearsSuffix}`;
    const rating = ` • ${mentor.rating} ${this.ui.starsLabel}`;
    return `${skills}${experience}${rating}`;
  }

  firstName(fullName: string | null | undefined): string {
    if (!fullName) {
      return '';
    }
    return fullName.trim().split(/\s+/)[0] ?? '';
  }

  trackFeedbackItem(item: MenteePendingFeedback): string {
    return `${item.sessionId}-${item.otherPersonUserId}`;
  }

  private handleSectionError(
    error: HttpErrorResponse,
    section: 'summary' | 'mentors' | 'sessions' | 'feedback'
  ): void {
    if (error.status === 401 || error.status === 403) {
      this.authService.handleUnauthorized();
      return;
    }

    if (section === 'summary') {
      this.summaryState = 'error';
      this.summaryError = this.ui.loadFailed;
    } else if (section === 'mentors') {
      this.mentorsState = 'error';
      this.mentorsError = this.ui.loadFailed;
    } else if (section === 'sessions') {
      this.sessionsState = 'error';
      this.sessionsError = this.ui.loadFailed;
    } else {
      this.feedbackState = 'error';
      this.feedbackError = this.ui.loadFailed;
    }
  }
}
