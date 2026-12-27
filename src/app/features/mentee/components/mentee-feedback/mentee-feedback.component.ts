import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../../core/services/auth.service';
import {
  ReceivedFeedbackListComponent,
  ReceivedFeedbackState
} from '../../../../shared/components/received-feedback-list/received-feedback-list.component';
import { MenteeUiConstants } from '../../../../shared/constants/mentee-ui.constants';
import { FeedbackHistoryItem } from '../../../../shared/models/feedback-history-item';
import { MenteeApiService } from '../../services/mentee-api.service';

@Component({
  selector: 'app-mentee-feedback',
  standalone: true,
  imports: [ReceivedFeedbackListComponent],
  templateUrl: './mentee-feedback.component.html',
  styleUrl: './mentee-feedback.component.css'
})
export class MenteeFeedbackComponent implements OnInit {
  private readonly menteeApi = inject(MenteeApiService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly ui = MenteeUiConstants;

  state: ReceivedFeedbackState = 'loading';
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

  private handleError(error: HttpErrorResponse): void {
    if (error.status === 401 || error.status === 403) {
      this.authService.handleUnauthorized();
      return;
    }

    this.state = 'error';
    this.loadError = this.ui.loadFailed;
  }
}
