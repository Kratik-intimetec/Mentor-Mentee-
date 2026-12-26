import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../../core/services/auth.service';
import { MenteeUiConstants } from '../../../../shared/constants/mentee-ui.constants';
import { getInitials } from '../../../../shared/utils/initials';
import { MentorDirectoryItem } from '../../models/mentee-dashboard';
import { MenteeApiService } from '../../services/mentee-api.service';

type SectionState = 'loading' | 'ready' | 'error';

@Component({
  selector: 'app-mentee-mentorships',
  standalone: true,
  templateUrl: './mentee-mentorships.component.html',
  styleUrl: './mentee-mentorships.component.css'
})
export class MenteeMentorshipsComponent implements OnInit {
  private readonly menteeApi = inject(MenteeApiService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly ui = MenteeUiConstants;
  readonly getInitials = getInitials;

  state: SectionState = 'loading';
  mentors: MentorDirectoryItem[] = [];
  loadError = '';
  actionError = '';
  sendingMentorId: number | null = null;

  ngOnInit(): void {
    this.loadMentors();
  }

  loadMentors(): void {
    this.state = 'loading';
    this.loadError = '';
    this.menteeApi
      .getMentors()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (mentors) => {
          this.mentors = mentors;
          this.state = 'ready';
        },
        error: (error: HttpErrorResponse) => this.handleError(error, true)
      });
  }

  requestLabel(mentor: MentorDirectoryItem): string {
    if (mentor.requestState === 'YourMentor') {
      return this.ui.yourMentor;
    }
    if (mentor.requestState === 'Pending' || !mentor.canSendRequest) {
      return mentor.requestState === 'Pending' ? this.ui.requestSent : this.ui.sendRequest;
    }
    return this.ui.sendRequest;
  }

  sendRequest(mentor: MentorDirectoryItem): void {
    if (!mentor.canSendRequest || this.sendingMentorId != null) {
      return;
    }

    this.actionError = '';
    this.sendingMentorId = mentor.userId;
    this.menteeApi
      .createMentorshipRequest({ mentorUserId: mentor.userId })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.sendingMentorId = null;
          this.loadMentors();
        },
        error: (error: HttpErrorResponse) => {
          this.sendingMentorId = null;
          this.handleError(error, false);
        }
      });
  }

  mentorMeta(mentor: MentorDirectoryItem): string {
    const skills = mentor.skills.join(' • ');
    const experience =
      mentor.yearsOfExperience == null
        ? ''
        : ` • ${mentor.yearsOfExperience}+ ${this.ui.yearsSuffix}`;
    return `${skills}${experience} • ${mentor.rating} ${this.ui.starsLabel}`;
  }

  private handleError(error: HttpErrorResponse, isLoad: boolean): void {
    if (error.status === 401 || error.status === 403) {
      this.authService.handleUnauthorized();
      return;
    }

    if (isLoad) {
      this.state = 'error';
      this.loadError = this.ui.loadFailed;
      return;
    }

    const body = error.error as { message?: string } | null;
    this.actionError = body?.message ?? this.ui.requestFailed;
  }
}
