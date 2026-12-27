import { HttpErrorResponse } from '@angular/common/http';
import {
  afterNextRender,
  Component,
  DestroyRef,
  Injector,
  OnInit,
  ViewChild,
  inject
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { interval } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { AppConstants } from '../../../../shared/constants/app.constants';
import { MentorUiConstants } from '../../../../shared/constants/mentor-ui.constants';
import {
  canJoinOnlineSession,
  isOnlineMeeting
} from '../../../../shared/utils/join-window';
import { formatSessionLocal } from '../../../../shared/utils/local-time';
import {
  CreateMentorSessionRequest,
  MentorSession,
  RescheduleMentorSessionRequest,
  ScheduleMeetingDraft,
  ScheduleMeetingMentee
} from '../../models/mentor-dashboard';
import { MentorApiService } from '../../services/mentor-api.service';
import { ScheduleMeetingFormComponent } from '../schedule-meeting-form/schedule-meeting-form.component';

type SectionState = 'loading' | 'ready' | 'error';
type SessionsView = 'list' | 'schedule';

@Component({
  selector: 'app-mentor-sessions',
  standalone: true,
  imports: [ScheduleMeetingFormComponent],
  templateUrl: './mentor-sessions.component.html',
  styleUrl: './mentor-sessions.component.css'
})
export class MentorSessionsComponent implements OnInit {
  @ViewChild(ScheduleMeetingFormComponent)
  private scheduleForm?: ScheduleMeetingFormComponent;

  private readonly mentorApi = inject(MentorApiService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);

  readonly ui = MentorUiConstants;
  readonly formatSessionLocal = formatSessionLocal;
  readonly isOnlineMeeting = isOnlineMeeting;

  view: SessionsView = 'list';
  rescheduleSessionId: number | null = null;
  /** Ticked so Join enablement re-evaluates without a full reload. */
  nowMs = Date.now();

  mentees: ScheduleMeetingMentee[] = [];
  menteesState: SectionState = 'loading';
  menteesError = '';

  sessions: MentorSession[] = [];
  sessionsState: SectionState = 'loading';
  sessionsError = '';

  scheduleError = '';
  scheduleSuccess = '';
  submitting = false;

  get isRescheduleMode(): boolean {
    return this.rescheduleSessionId != null;
  }

  get formTitle(): string {
    return this.isRescheduleMode ? this.ui.rescheduleMeetingsTitle : this.ui.scheduleMeetingsTitle;
  }

  get formSubmitLabel(): string {
    return this.isRescheduleMode ? this.ui.rescheduleMeetingSubmit : this.ui.scheduleMeetingSubmit;
  }

  ngOnInit(): void {
    this.loadSessions();
    interval(AppConstants.joinWindowRefreshIntervalMs)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.nowMs = Date.now();
      });
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const raw = params.get('reschedule');
      const sessionId = raw ? Number(raw) : NaN;
      if (Number.isInteger(sessionId) && sessionId > 0) {
        this.openReschedule(sessionId);
      }
    });
  }

  canJoin(session: MentorSession): boolean {
    return canJoinOnlineSession(
      session.meetingType,
      session.meetingLink,
      session.startTimeUtc,
      session.durationMinutes,
      this.nowMs
    );
  }

  openSchedule(): void {
    this.rescheduleSessionId = null;
    this.view = 'schedule';
    this.scheduleError = '';
    this.scheduleSuccess = '';
    this.ensureMenteesLoaded(() => this.scheduleForm?.resetForm());
  }

  openReschedule(sessionId: number): void {
    this.rescheduleSessionId = sessionId;
    this.view = 'schedule';
    this.scheduleError = '';
    this.scheduleSuccess = '';
    this.ensureMenteesLoaded(() => this.loadSessionForReschedule(sessionId));
  }

  backToList(): void {
    this.view = 'list';
    this.rescheduleSessionId = null;
    this.scheduleError = '';
    this.scheduleSuccess = '';
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {},
      replaceUrl: true
    });
  }

  loadMentees(): void {
    this.menteesState = 'loading';
    this.menteesError = '';
    this.mentorApi
      .getMentees()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (mentees) => {
          this.mentees = mentees.map((m) => ({
            menteeUserId: m.menteeUserId,
            name: m.name,
            email: m.email
          }));
          this.menteesState = 'ready';
        },
        error: (error: HttpErrorResponse) => this.handleLoadError(error, 'mentees')
      });
  }

  loadSessions(): void {
    this.sessionsState = 'loading';
    this.sessionsError = '';
    this.mentorApi
      .getUpcomingMentorSessions()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (sessions) => {
          this.sessions = sessions;
          this.nowMs = Date.now();
          this.sessionsState = 'ready';
        },
        error: (error: HttpErrorResponse) => this.handleLoadError(error, 'sessions')
      });
  }

  onScheduleMeeting(draft: ScheduleMeetingDraft): void {
    if (this.submitting) {
      return;
    }

    this.scheduleError = '';
    this.scheduleSuccess = '';

    const topic = draft.meetingTopic.trim();
    if (!topic) {
      this.scheduleError = this.ui.scheduleTopicRequired;
      return;
    }

    if (draft.menteeUserIds.length === 0) {
      this.scheduleError = this.ui.scheduleMenteesRequired;
      return;
    }

    const start = new Date(draft.dateTime);
    if (!draft.dateTime || Number.isNaN(start.getTime()) || start.getTime() <= Date.now()) {
      this.scheduleError = this.ui.scheduleStartMustBeFuture;
      return;
    }

    if (
      !Number.isFinite(draft.durationMinutes) ||
      draft.durationMinutes <= 0 ||
      draft.durationMinutes > 240
    ) {
      this.scheduleError = this.ui.scheduleDurationInvalid;
      return;
    }

    const meetingLink =
      draft.meetingType === 'Online' ? draft.meetingLink.trim() : '';
    if (draft.meetingType === 'Online') {
      try {
        const uri = new URL(meetingLink);
        if (uri.protocol !== 'https:') {
          this.scheduleError = this.ui.scheduleOnlineLinkRequired;
          return;
        }
      } catch {
        this.scheduleError = this.ui.scheduleOnlineLinkRequired;
        return;
      }
    }

    const request: CreateMentorSessionRequest | RescheduleMentorSessionRequest = {
      topic,
      startTimeUtc: start.toISOString(),
      durationMinutes: draft.durationMinutes,
      meetingType: draft.meetingType,
      meetingLink: draft.meetingType === 'Online' ? meetingLink : null,
      menteeUserIds: draft.menteeUserIds
    };

    this.submitting = true;
    const sessionId = this.rescheduleSessionId;
    const request$ =
      sessionId == null
        ? this.mentorApi.createSession(request)
        : this.mentorApi.rescheduleSession(sessionId, request);

    request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.submitting = false;
        this.scheduleForm?.resetForm();
        this.scheduleSuccess = this.isRescheduleMode
          ? this.ui.rescheduleSessionSuccess
          : this.ui.scheduleSessionSuccess;
        this.rescheduleSessionId = null;
        this.view = 'list';
        void this.router.navigate([], {
          relativeTo: this.route,
          queryParams: {},
          replaceUrl: true
        });
        this.loadSessions();
      },
      error: (error: HttpErrorResponse) => {
        this.submitting = false;
        this.handleScheduleError(error);
      }
    });
  }

  participantsLabel(session: MentorSession): string {
    return session.participants.map((p) => p.name).filter(Boolean).join(', ');
  }

  private ensureMenteesLoaded(onReady: () => void): void {
    if (this.menteesState === 'ready') {
      this.runAfterFormViewReady(onReady);
      return;
    }

    this.menteesState = 'loading';
    this.menteesError = '';
    this.mentorApi
      .getMentees()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (mentees) => {
          this.mentees = mentees.map((m) => ({
            menteeUserId: m.menteeUserId,
            name: m.name,
            email: m.email
          }));
          this.menteesState = 'ready';
          this.runAfterFormViewReady(onReady);
        },
        error: (error: HttpErrorResponse) => this.handleLoadError(error, 'mentees')
      });
  }

  /** Waits one macrotask so `@ViewChild` resolves after the form enters the DOM. */
  private runAfterFormViewReady(onReady: () => void): void {
    afterNextRender(onReady, { injector: this.injector });
  }

  private loadSessionForReschedule(sessionId: number): void {
    this.mentorApi
      .getMentorSession(sessionId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (session) => {
          this.scheduleForm?.populateFromSession(session);
        },
        error: (error: HttpErrorResponse) => {
          if (error.status === 401 || error.status === 403) {
            this.authService.handleUnauthorized();
            return;
          }

          this.scheduleError = this.ui.rescheduleSessionLoadFailed;
          this.rescheduleSessionId = null;
          this.view = 'list';
        }
      });
  }

  private handleScheduleError(error: HttpErrorResponse): void {
    if (error.status === 401 || error.status === 403) {
      this.authService.handleUnauthorized();
      return;
    }

    const body = error.error as { message?: string } | undefined;
    if (error.status === 409) {
      this.scheduleError = body?.message ?? this.ui.scheduleSessionConflict;
      return;
    }

    this.scheduleError =
      body?.message ??
      (this.isRescheduleMode ? this.ui.rescheduleSessionFailed : this.ui.scheduleSessionFailed);
  }

  private handleLoadError(error: HttpErrorResponse, section: 'mentees' | 'sessions'): void {
    if (error.status === 401 || error.status === 403) {
      this.authService.handleUnauthorized();
      return;
    }

    if (section === 'mentees') {
      this.menteesState = 'error';
      this.menteesError = this.ui.loadFailed;
    } else {
      this.sessionsState = 'error';
      this.sessionsError = this.ui.loadFailed;
    }
  }
}
