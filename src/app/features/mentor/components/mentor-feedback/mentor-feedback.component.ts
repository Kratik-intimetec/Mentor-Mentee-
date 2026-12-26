import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../../core/services/auth.service';
import { MentorUiConstants } from '../../../../shared/constants/mentor-ui.constants';
import { parseUtcDate } from '../../../../shared/utils/local-time';
import { FeedbackHistoryItem } from '../../models/mentor-dashboard';
import { MentorApiService } from '../../services/mentor-api.service';

type SectionState = 'loading' | 'ready' | 'error';

@Component({
  selector: 'app-mentor-feedback',
  standalone: true,
  templateUrl: './mentor-feedback.component.html',
  styleUrl: './mentor-feedback.component.css'
})
export class MentorFeedbackComponent implements OnInit {
  private readonly mentorApi = inject(MentorApiService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly ui = MentorUiConstants;

  state: SectionState = 'loading';
  items: FeedbackHistoryItem[] = [];
  loadError = '';

  ngOnInit(): void {
    this.loadHistory();
  }

  loadHistory(): void {
    this.state = 'loading';
    this.loadError = '';
    this.mentorApi
      .getFeedbackHistory()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (items) => {
          this.items = items;
          this.state = 'ready';
        },
        error: (error: HttpErrorResponse) => this.handleError(error)
      });
  }

  formatDate(utc: string): string {
    const date = parseUtcDate(utc);
    if (Number.isNaN(date.getTime())) {
      return '';
    }

    return new Intl.DateTimeFormat(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    }).format(date);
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
