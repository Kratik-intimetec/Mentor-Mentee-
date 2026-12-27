import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export function roleGuard(expectedRole: 'Mentor' | 'Mentee'): CanActivateFn {
  return () => {
    const authService = inject(AuthService);
    const router = inject(Router);

    if (!authService.isAuthenticated()) {
      if (authService.hasQuizSession()) {
        return router.createUrlTree(['/signup']);
      }
      return router.createUrlTree(['/login']);
    }

    const role = authService.getRole();
    if (role === expectedRole) {
      return true;
    }

    return router.createUrlTree([authService.getHomeRoute()]);
  };
}
