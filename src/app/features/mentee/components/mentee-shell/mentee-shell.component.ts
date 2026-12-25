import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { MenteeUiConstants } from '../../../../shared/constants/mentee-ui.constants';
import { getInitials } from '../../../../shared/utils/initials';
import { MenteeApiService } from '../../services/mentee-api.service';

@Component({
  selector: 'app-mentee-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './mentee-shell.component.html',
  styleUrl: './mentee-shell.component.css'
})
export class MenteeShellComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly menteeApi = inject(MenteeApiService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly ui = MenteeUiConstants;

  displayName = '';
  roleLabel = 'Mentee';
  initials = '?';
  sidebarOpen = true;

  ngOnInit(): void {
    this.menteeApi
      .getProfile()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (profile) => {
          this.displayName = profile.name;
          this.roleLabel = profile.role;
          this.initials = getInitials(profile.name);
        },
        error: () => {
          this.displayName = '';
          this.roleLabel = 'Mentee';
          this.initials = '?';
        }
      });
  }

  toggleSidebar(): void {
    this.sidebarOpen = !this.sidebarOpen;
  }

  logout(): void {
    this.authService.logout();
    void this.router.navigate(['/login']);
  }
}
