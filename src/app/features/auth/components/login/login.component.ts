import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { LoginErrorResponse } from '../../models/login-error-response';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  loginForm = this.formBuilder.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required]
  });

  isSubmitting = false;
  errorMessage = '';
  showPassword = false;

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }
  onSubmit(): void {
    this.errorMessage = '';

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    const { email, password } = this.loginForm.getRawValue();
    this.isSubmitting = true;

    this.authService
      .login({ email: email ?? '', password: password ?? '' })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
      next: (response) => {
        this.isSubmitting = false;
        if (response.token) {
          if (response.tokenPurpose === 'quiz' || this.authService.hasQuizSession()) {
            void this.router.navigate(['/signup'], { queryParams: { resumeQuiz: '1' } });
            return;
          }
          void this.router.navigate([this.authService.getHomeRoute()]);
          return;
        }
        this.errorMessage = 'Login succeeded but no authentication token was returned.';
      },
      error: (error) => {
        this.isSubmitting = false;
        const body = error.error as LoginErrorResponse | undefined;
        this.errorMessage = body?.message ?? 'Login failed. Please try again.';
      }
    });
  }

  showError(controlName: 'email' | 'password'): boolean {
    const control = this.loginForm.get(controlName);
    return !!control && control.invalid && control.touched;
  }

  getEmailErrorMessage(): string | null {
    const control = this.loginForm.get('email');
    if (!control || !control.touched || control.valid) {
      return null;
    }
    if (control.hasError('required')) {
      return 'Email is required.';
    }
    if (control.hasError('email')) {
      return 'Please enter a valid email address.';
    }
    return null;
  }
}
