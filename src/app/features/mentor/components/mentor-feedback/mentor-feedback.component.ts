import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../../core/services/auth.service';
import {
  ReceivedFeedbackListComponent,
  ReceivedFeedbackState
} from '../../../../shared/components/received-feedback-list/received-feedback-list.component';
import { MentorUiConstants } from '../../../../shared/constants/mentor-ui.constants';
import { FeedbackHistoryItem } from '../../../../shared/models/feedback-history-item';
import { MentorApiService } from '../../services/mentor-api.service';

@Component({
  selector: 'app-mentor-feedback',
  standalone: true,
  imports: [ReceivedFeedbackListComponent],
  templateUrl: './mentor-feedback.component.html',
  styleUrl: './mentor-feedback.component.css'
})
export class MentorFeedbackComponent implements OnInit {
  private readonly mentorApi = inject(MentorApiService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly ui = MentorUiConstants;

  state: ReceivedFeedbackState = 'loading';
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

  private handleError(error: HttpErrorResponse): void {
    if (error.status === 401 || error.status === 403) {
      this.authService.handleUnauthorized();
      return;
    }

    this.state = 'error';
    this.loadError = this.ui.loadFailed;
  }
}
