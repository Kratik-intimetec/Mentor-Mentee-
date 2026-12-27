import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AppConstants } from '../../constants/app.constants';
import { nonWhitespaceRequired } from '../../validators/whitespace.validator';

export interface FillFeedbackSubmitPayload {
  rating: number;
  comment: string;
}

@Component({
  selector: 'app-fill-feedback-dialog',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './fill-feedback-dialog.component.html',
  styleUrl: './fill-feedback-dialog.component.css'
})
export class FillFeedbackDialogComponent implements OnChanges {
  private readonly formBuilder = inject(FormBuilder);

  @Input({ required: true }) open = false;
  @Input({ required: true }) otherPersonName = '';
  @Input({ required: true }) sessionId: number | null = null;
  @Input() meetingIdLabel = 'Meeting ID';
  @Input() ratingLabel = 'Rating';
  @Input() commentLabel = 'Comment';
  @Input() submitLabel = 'Submit';
  @Input() cancelLabel = 'Cancel';
  @Input() title = 'Fill Feedback';
  @Input() ratingRequiredMessage = 'Select a rating from 1 to 5.';
  @Input() commentRequiredMessage = 'Comment is required.';
  @Input() commentTooLongMessage = 'Comment must be 500 characters or fewer.';
  @Input() saving = false;
  @Input() errorMessage = '';

  @Output() readonly cancelled = new EventEmitter<void>();
  @Output() readonly submitted = new EventEmitter<FillFeedbackSubmitPayload>();

  readonly maxCommentLength = AppConstants.feedbackCommentMaxLength;
  readonly ratingOptions = [1, 2, 3, 4, 5];

  readonly form = this.formBuilder.nonNullable.group({
    rating: [0 as number, [Validators.required, Validators.min(1), Validators.max(5)]],
    comment: [
      '',
      [nonWhitespaceRequired(), Validators.maxLength(AppConstants.feedbackCommentMaxLength)]
    ]
  });

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open']?.currentValue === true && changes['open'].previousValue !== true) {
      this.form.reset({ rating: 0, comment: '' });
      this.form.markAsUntouched();
    }
  }

  onCancel(): void {
    if (this.saving) {
      return;
    }
    this.cancelled.emit();
  }

  onSubmit(): void {
    if (this.saving) {
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { rating, comment } = this.form.getRawValue();
    this.submitted.emit({ rating, comment: comment.trim() });
  }

  selectRating(value: number): void {
    this.form.controls.rating.setValue(value);
    this.form.controls.rating.markAsTouched();
  }

  showRatingError(): boolean {
    const control = this.form.controls.rating;
    return control.touched && (control.value < 1 || control.value > 5);
  }

  showCommentError(): boolean {
    const control = this.form.controls.comment;
    return control.invalid && control.touched;
  }

  commentErrorText(): string {
    const control = this.form.controls.comment;
    if (control.hasError('required')) {
      return this.commentRequiredMessage;
    }
    if (control.hasError('maxlength')) {
      return this.commentTooLongMessage;
    }
    return this.commentRequiredMessage;
  }
}
