import { Component, inject, input, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MentorUiConstants } from '../../../../shared/constants/mentor-ui.constants';
import { toDatetimeLocalValue } from '../../../../shared/utils/local-time';
import {
  MentorSession,
  ScheduleMeetingDraft,
  ScheduleMeetingMentee,
  ScheduleMeetingType
} from '../../models/mentor-dashboard';

@Component({
  selector: 'app-schedule-meeting-form',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './schedule-meeting-form.component.html',
  styleUrl: './schedule-meeting-form.component.css'
})
export class ScheduleMeetingFormComponent {
  readonly mentees = input<ScheduleMeetingMentee[]>([]);
  readonly submitError = input<string>('');
  readonly submitting = input(false);
  readonly submitLabel = input<string>(MentorUiConstants.scheduleMeetingSubmit);
  readonly scheduleMeeting = output<ScheduleMeetingDraft>();

  readonly ui = MentorUiConstants;

  private readonly formBuilder = inject(FormBuilder);

  readonly form = this.formBuilder.nonNullable.group({
    meetingId: [{ value: '', disabled: true }],
    meetingTopic: [''],
    dateTime: [''],
    durationMinutes: [30],
    meetingType: this.formBuilder.nonNullable.control<ScheduleMeetingType>('Offline'),
    venue: [''],
    meetingLink: [''],
    selectedMenteeIds: this.formBuilder.nonNullable.control<number[]>([])
  });

  get meetingType(): ScheduleMeetingType {
    return this.form.controls.meetingType.value;
  }

  get isOffline(): boolean {
    return this.meetingType === 'Offline';
  }

  selectMeetingType(type: ScheduleMeetingType): void {
    this.form.controls.meetingType.setValue(type);
    if (type === 'Online') {
      this.form.controls.venue.setValue('');
    } else {
      this.form.controls.meetingLink.setValue('');
    }
  }

  isMenteeSelected(menteeUserId: number): boolean {
    return this.form.controls.selectedMenteeIds.value.includes(menteeUserId);
  }

  toggleMentee(menteeUserId: number): void {
    const current = this.form.controls.selectedMenteeIds.value;
    if (current.includes(menteeUserId)) {
      this.form.controls.selectedMenteeIds.setValue(current.filter((id) => id !== menteeUserId));
    } else {
      this.form.controls.selectedMenteeIds.setValue([...current, menteeUserId]);
    }
  }

  onScheduleMeeting(): void {
    const raw = this.form.getRawValue();
    this.scheduleMeeting.emit({
      meetingTopic: raw.meetingTopic,
      dateTime: raw.dateTime,
      durationMinutes: raw.durationMinutes > 0 ? raw.durationMinutes : 30,
      meetingType: raw.meetingType,
      meetingLink: raw.meetingType === 'Online' ? raw.meetingLink : '',
      menteeUserIds: [...raw.selectedMenteeIds]
    });
  }

  /** Parent calls this after a successful create — keeps values on 409/validation errors. */
  resetForm(): void {
    this.form.reset({
      meetingId: '',
      meetingTopic: '',
      dateTime: '',
      durationMinutes: 30,
      meetingType: 'Offline',
      venue: '',
      meetingLink: '',
      selectedMenteeIds: []
    });
  }

  /** Prefills the form for reschedule without clearing on validation/409 errors. */
  populateFromSession(session: MentorSession): void {
    const meetingType: ScheduleMeetingType =
      session.meetingType === 'Online' ? 'Online' : 'Offline';

    this.form.reset({
      meetingId: String(session.id),
      meetingTopic: session.topic,
      dateTime: toDatetimeLocalValue(session.startTimeUtc),
      durationMinutes: session.durationMinutes > 0 ? session.durationMinutes : 30,
      meetingType,
      venue: '',
      meetingLink: meetingType === 'Online' ? (session.meetingLink ?? '') : '',
      selectedMenteeIds: session.participants.map((p) => p.menteeUserId)
    });
  }
}
