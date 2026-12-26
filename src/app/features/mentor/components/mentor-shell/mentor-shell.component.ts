import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { NotificationsBellComponent } from '../../../../shared/components/notifications-bell/notifications-bell.component';
import { MentorUiConstants } from '../../../../shared/constants/mentor-ui.constants';
import { getInitials } from '../../../../shared/utils/initials';
import { MentorApiService } from '../../services/mentor-api.service';

@Component({
  selector: 'app-mentor-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, NotificationsBellComponent],
  templateUrl: './mentor-shell.component.html',
  styleUrl: './mentor-shell.component.css'
})
export class MentorShellComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly mentorApi = inject(MentorApiService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly ui = MentorUiConstants;

  displayName = '';
  roleLabel = 'Mentor';
  initials = '?';
  sidebarOpen = true;

  ngOnInit(): void {
    this.roleLabel = this.authService.getRole() ?? 'Mentor';

    this.mentorApi
      .getProfile()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (profile) => {
          this.displayName = profile.name;
          this.initials = getInitials(profile.name);
        },
        error: () => {
          this.displayName = '';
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
