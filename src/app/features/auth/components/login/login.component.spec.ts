import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
  let fixture: ComponentFixture<LoginComponent>;
  let component: LoginComponent;
  let authService: jasmine.SpyObj<AuthService>;
  let router: Router;

  beforeEach(async () => {
    authService = jasmine.createSpyObj<AuthService>('AuthService', [
      'login',
      'getHomeRoute',
      'hasQuizSession'
    ]);
    authService.getHomeRoute.and.returnValue('/mentee/dashboard');
    authService.hasQuizSession.and.returnValue(false);

    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [provideRouter([]), { provide: AuthService, useValue: authService }]
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.returnValue(Promise.resolve(true));
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('stores token via AuthService and navigates to role home when login returns success and token', () => {
    authService.login.and.returnValue(
      of({ userId: 1, email: 'test@example.com', fullName: 'Test User', token: 'jwt' })
    );

    component.loginForm.setValue({
      email: 'test@example.com',
      password: 'test-password'
    });
    component.onSubmit();

    expect(authService.login).toHaveBeenCalledWith({
      email: 'test@example.com',
      password: 'test-password'
    });
    expect(router.navigate).toHaveBeenCalledWith(['/mentee/dashboard']);
  });

  it('does not navigate to home when login succeeds without a token', () => {
    authService.login.and.returnValue(
      of({ userId: 1, email: 'test@example.com', fullName: 'Test User', token: '' })
    );

    component.loginForm.setValue({
      email: 'test@example.com',
      password: 'test-password'
    });
    component.onSubmit();

    expect(authService.login).toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
    expect(component.errorMessage).toContain('token');
  });

  it('shows API error message when login fails', () => {
    authService.login.and.returnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 401,
            error: { message: 'Invalid email or password.' }
          })
      )
    );

    component.loginForm.setValue({
      email: 'test@example.com',
      password: 'wrong'
    });
    component.onSubmit();

    expect(component.errorMessage).toBe('Invalid email or password.');
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('shows fallback error when login fails with an empty error body', () => {
    authService.login.and.returnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 500,
            error: {}
          })
      )
    );

    component.loginForm.setValue({
      email: 'test@example.com',
      password: 'test-password'
    });
    component.onSubmit();

    expect(component.errorMessage).toBe('Login failed. Please try again.');
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('does not call AuthService.login when the form is invalid', () => {
    component.loginForm.setValue({
      email: '',
      password: ''
    });

    component.onSubmit();

    expect(authService.login).not.toHaveBeenCalled();
    expect(component.loginForm.get('email')?.touched).toBeTrue();
    expect(component.loginForm.get('password')?.touched).toBeTrue();
  });

  it('does not prefill email or password on the login form', () => {
    fixture.detectChanges();
    expect(component.loginForm.getRawValue()).toEqual({ email: '', password: '' });
  });

  it('associates visible labels with email and password inputs', () => {
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    const emailLabel = element.querySelector('label[for="email"]');
    const passwordLabel = element.querySelector('label[for="password"]');
    const emailInput = element.querySelector<HTMLInputElement>('#email');
    const passwordInput = element.querySelector<HTMLInputElement>('#password');

    expect(emailLabel?.textContent?.trim()).toBe('Email');
    expect(passwordLabel?.textContent?.trim()).toBe('Password');
    expect(emailInput).not.toBeNull();
    expect(passwordInput).not.toBeNull();
  });

  it('shows Email is required when email is empty', () => {
    component.loginForm.get('email')?.markAsTouched();
    expect(component.getEmailErrorMessage()).toBe('Email is required.');
  });

  it('shows format message when email is invalid', () => {
    component.loginForm.get('email')?.setValue('not-an-email');
    component.loginForm.get('email')?.markAsTouched();
    expect(component.getEmailErrorMessage()).toBe('Please enter a valid email address.');
  });
});
