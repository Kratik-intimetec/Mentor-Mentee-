import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { MenteeUiConstants } from '../../../../shared/constants/mentee-ui.constants';
import { getInitials } from '../../../../shared/utils/initials';
import { formatSessionLocal } from '../../../../shared/utils/local-time';
import {
  MenteeDashboardSummary,
  RecommendedMentor,
  UpcomingSession
} from '../../models/mentee-dashboard';
import { MenteeApiService } from '../../services/mentee-api.service';

type SectionState = 'loading' | 'ready' | 'error';

@Component({
  selector: 'app-mentee-dashboard',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './mentee-dashboard.component.html',
  styleUrl: './mentee-dashboard.component.css'
})
export class MenteeDashboardComponent implements OnInit {
  private readonly menteeApi = inject(MenteeApiService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly ui = MenteeUiConstants;
  readonly getInitials = getInitials;
  readonly formatSessionLocal = formatSessionLocal;

  summaryState: SectionState = 'loading';
  mentorsState: SectionState = 'loading';
  sessionsState: SectionState = 'loading';

  summary: MenteeDashboardSummary | null = null;
  mentors: RecommendedMentor[] = [];
  sessions: UpcomingSession[] = [];

  summaryError = '';
  mentorsError = '';
  sessionsError = '';

  ngOnInit(): void {
    this.loadSummary();
    this.loadMentors();
    this.loadSessions();
  }

  loadSummary(): void {
    this.summaryState = 'loading';
    this.summaryError = '';
    this.menteeApi
      .getSummary()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (summary) => {
          this.summary = summary;
          this.summaryState = 'ready';
        },
        error: (error: HttpErrorResponse) => this.handleSectionError(error, 'summary')
      });
  }

  loadMentors(): void {
    this.mentorsState = 'loading';
    this.mentorsError = '';
    this.menteeApi
      .getRecommendedMentors()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (mentors) => {
          this.mentors = mentors;
          this.mentorsState = 'ready';
        },
        error: (error: HttpErrorResponse) => this.handleSectionError(error, 'mentors')
      });
  }

  loadSessions(): void {
    this.sessionsState = 'loading';
    this.sessionsError = '';
    this.menteeApi
      .getUpcomingSessions()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (sessions) => {
          this.sessions = sessions;
          this.sessionsState = 'ready';
        },
        error: (error: HttpErrorResponse) => this.handleSectionError(error, 'sessions')
      });
  }

  mentorMeta(mentor: RecommendedMentor): string {
    const skills = mentor.skills.join(' • ');
    const experience =
      mentor.yearsOfExperience == null
        ? ''
        : ` • ${mentor.yearsOfExperience}+ ${this.ui.yearsSuffix}`;
    const rating = ` • ${mentor.rating} ${this.ui.starsLabel}`;
    return `${skills}${experience}${rating}`;
  }

  firstName(fullName: string | null | undefined): string {
    if (!fullName) {
      return '';
    }
    return fullName.trim().split(/\s+/)[0] ?? '';
  }

  private handleSectionError(
    error: HttpErrorResponse,
    section: 'summary' | 'mentors' | 'sessions'
  ): void {
    if (error.status === 401 || error.status === 403) {
      this.authService.handleUnauthorized();
      return;
    }

    if (section === 'summary') {
      this.summaryState = 'error';
      this.summaryError = this.ui.loadFailed;
    } else if (section === 'mentors') {
      this.mentorsState = 'error';
      this.mentorsError = this.ui.loadFailed;
    } else {
      this.sessionsState = 'error';
      this.sessionsError = this.ui.loadFailed;
    }
  }
}
