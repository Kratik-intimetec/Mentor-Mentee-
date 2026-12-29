import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const token = authService.getActiveToken();

  const authReq = token
    ? req.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`
        }
      })
    : req;

  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      const isAnonymousAuthRequest =
        req.url.includes('/auth/login') || req.url.includes('/auth/register');
      if (error.status === 401 && !isAnonymousAuthRequest) {
        authService.handleUnauthorized();
      }
      return throwError(() => error);
    })
  );
};
