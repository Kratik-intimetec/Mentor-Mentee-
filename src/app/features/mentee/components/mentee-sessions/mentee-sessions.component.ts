import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { AppConstants } from '../../../../shared/constants/app.constants';
import { MenteeUiConstants } from '../../../../shared/constants/mentee-ui.constants';
import {
  canJoinOnlineSession,
  isOnlineMeeting
} from '../../../../shared/utils/join-window';
import { formatSessionLocal } from '../../../../shared/utils/local-time';
import { MenteeSession } from '../../models/mentee-dashboard';
import { MenteeApiService } from '../../services/mentee-api.service';

type SectionState = 'loading' | 'ready' | 'error';

@Component({
  selector: 'app-mentee-sessions',
  standalone: true,
  templateUrl: './mentee-sessions.component.html',
  styleUrl: './mentee-sessions.component.css'
})
export class MenteeSessionsComponent implements OnInit {
  private readonly menteeApi = inject(MenteeApiService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly ui = MenteeUiConstants;
  readonly formatSessionLocal = formatSessionLocal;
  readonly isOnlineMeeting = isOnlineMeeting;

  state: SectionState = 'loading';
  sessions: MenteeSession[] = [];
  loadError = '';
  /** Ticked so Join enablement re-evaluates without a full reload. */
  nowMs = Date.now();

  ngOnInit(): void {
    this.loadSessions();
    interval(AppConstants.joinWindowRefreshIntervalMs)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.nowMs = Date.now();
      });
  }

  loadSessions(): void {
    this.state = 'loading';
    this.loadError = '';
    this.menteeApi
      .getSessionsUpcoming()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (sessions) => {
          this.sessions = sessions;
          this.nowMs = Date.now();
          this.state = 'ready';
        },
        error: (error: HttpErrorResponse) => this.handleError(error)
      });
  }

  canJoin(session: MenteeSession): boolean {
    return canJoinOnlineSession(
      session.meetingType,
      session.meetingLink,
      session.startTimeUtc,
      session.durationMinutes,
      this.nowMs
    );
  }

  private handleError(error: HttpErrorResponse): void {
    if (error.status === 401 || error.status === 403) {
      this.authService.handleUnauthorized();
      return;
    }

    this.state = 'error';
    this.loadError = this.ui.loadFailed;
  }
}
