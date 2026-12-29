import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../../core/services/auth.service';
import { MentorUiConstants } from '../../../../shared/constants/mentor-ui.constants';
import { getInitials } from '../../../../shared/utils/initials';
import { MentorMentee } from '../../models/mentor-dashboard';
import { MentorApiService } from '../../services/mentor-api.service';

type SectionState = 'loading' | 'ready' | 'error';

@Component({
  selector: 'app-mentor-mentees',
  standalone: true,
  templateUrl: './mentor-mentees.component.html',
  styleUrl: './mentor-mentees.component.css'
})
export class MentorMenteesComponent implements OnInit {
  private readonly mentorApi = inject(MentorApiService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly ui = MentorUiConstants;
  readonly getInitials = getInitials;

  state: SectionState = 'loading';
  mentees: MentorMentee[] = [];
  loadError = '';

  ngOnInit(): void {
    this.loadMentees();
  }

  loadMentees(): void {
    this.state = 'loading';
    this.loadError = '';
    this.mentorApi
      .getMentees()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (mentees) => {
          this.mentees = mentees;
          this.state = 'ready';
        },
        error: (error: HttpErrorResponse) => this.handleError(error)
      });
  }

  skillsLabel(skills: string[]): string {
    return skills.join(' • ');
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
