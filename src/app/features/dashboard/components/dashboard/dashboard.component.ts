import { Component, inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { UserProfile } from '../../../../core/models/user-profile';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  profile: UserProfile | null = null;
  errorMessage = '';

  ngOnInit(): void {
    this.authService.getCurrentUser().subscribe({
      next: (profile) => {
        this.profile = profile;
      },
      error: () => {
        this.errorMessage = 'Could not load your profile.';
      }
    });
  }

  logout(): void {
    this.authService.logout();
    void this.router.navigate(['/login']);
  }
}