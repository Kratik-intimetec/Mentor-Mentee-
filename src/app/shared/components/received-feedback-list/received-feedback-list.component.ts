import { Component, input, output } from '@angular/core';
import { parseUtcDate } from '../../utils/local-time';
import { FeedbackHistoryItem } from '../../models/feedback-history-item';

export type ReceivedFeedbackState = 'loading' | 'ready' | 'error';

@Component({
  selector: 'app-received-feedback-list',
  standalone: true,
  templateUrl: './received-feedback-list.component.html',
  styleUrl: './received-feedback-list.component.css'
})
export class ReceivedFeedbackListComponent {
  readonly title = input.required<string>();
  readonly state = input.required<ReceivedFeedbackState>();
  readonly items = input<FeedbackHistoryItem[]>([]);
  readonly loadError = input('');
  readonly loadingLabel = input('Loading...');
  readonly emptyLabel = input('No feedback received yet');
  readonly retryLabel = input('Retry');
  readonly meetingIdLabel = input('Meeting ID');
  readonly sessionLabel = input('Session');
  readonly ratingLabel = input('Rating');
  readonly submittedLabel = input('Submitted');
  readonly retry = output<void>();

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
}
