import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';
import { homeRedirectGuard } from './core/guards/home-redirect.guard';
import { roleGuard } from './core/guards/role.guard';
import { LoginComponent } from './features/auth/components/login/login.component';
import { SignupComponent } from './features/auth/components/signup/signup.component';
import { MenteeDashboardComponent } from './features/mentee/components/mentee-dashboard/mentee-dashboard.component';
import { MenteeFeedbackComponent } from './features/mentee/components/mentee-feedback/mentee-feedback.component';
import { MenteeMentorshipsComponent } from './features/mentee/components/mentee-mentorships/mentee-mentorships.component';
import { MenteeProfileComponent } from './features/mentee/components/mentee-profile/mentee-profile.component';
import { MenteeSessionsComponent } from './features/mentee/components/mentee-sessions/mentee-sessions.component';
import { MenteeShellComponent } from './features/mentee/components/mentee-shell/mentee-shell.component';
import { MentorDashboardComponent } from './features/mentor/components/mentor-dashboard/mentor-dashboard.component';
import { MentorFeedbackComponent } from './features/mentor/components/mentor-feedback/mentor-feedback.component';
import { MentorMenteesComponent } from './features/mentor/components/mentor-mentees/mentor-mentees.component';
import { MentorProfileComponent } from './features/mentor/components/mentor-profile/mentor-profile.component';
import { MentorSessionsComponent } from './features/mentor/components/mentor-sessions/mentor-sessions.component';
import { MentorShellComponent } from './features/mentor/components/mentor-shell/mentor-shell.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: 'login', component: LoginComponent, canActivate: [guestGuard] },
  { path: 'signup', component: SignupComponent, canActivate: [guestGuard] },
  {
    path: 'mentee',
    canActivate: [authGuard, roleGuard('Mentee')],
    component: MenteeShellComponent,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: 'dashboard', component: MenteeDashboardComponent },
      { path: 'mentorships', component: MenteeMentorshipsComponent },
      { path: 'sessions', component: MenteeSessionsComponent },
      { path: 'feedback', component: MenteeFeedbackComponent },
      { path: 'profile', component: MenteeProfileComponent }
    ]
  },
  {
    path: 'mentor',
    canActivate: [authGuard, roleGuard('Mentor')],
    component: MentorShellComponent,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: 'dashboard', component: MentorDashboardComponent },
      { path: 'mentees', component: MentorMenteesComponent },
      { path: 'sessions', component: MentorSessionsComponent },
      { path: 'feedback', component: MentorFeedbackComponent },
      { path: 'profile', component: MentorProfileComponent }
    ]
  },
  {
    path: 'dashboard',
    canActivate: [homeRedirectGuard],
    component: LoginComponent
  },
  { path: '**', redirectTo: 'login' }
];
