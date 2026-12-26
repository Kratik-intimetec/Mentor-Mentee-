import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../../core/services/auth.service';
import { MenteeUiConstants } from '../../../../shared/constants/mentee-ui.constants';
import { parseUtcDate } from '../../../../shared/utils/local-time';
import { FeedbackHistoryItem } from '../../models/mentee-dashboard';
import { MenteeApiService } from '../../services/mentee-api.service';

type SectionState = 'loading' | 'ready' | 'error';

@Component({
  selector: 'app-mentee-feedback',
  standalone: true,
  templateUrl: './mentee-feedback.component.html',
  styleUrl: './mentee-feedback.component.css'
})
export class MenteeFeedbackComponent implements OnInit {
  private readonly menteeApi = inject(MenteeApiService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly ui = MenteeUiConstants;

  state: SectionState = 'loading';
  items: FeedbackHistoryItem[] = [];
  loadError = '';

  ngOnInit(): void {
    this.loadHistory();
  }

  loadHistory(): void {
    this.state = 'loading';
    this.loadError = '';
    this.menteeApi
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
