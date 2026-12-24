import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { SignupComponent } from './signup.component';

describe('SignupComponent', () => {
  let fixture: ComponentFixture<SignupComponent>;
  let component: SignupComponent;
  let authService: jasmine.SpyObj<AuthService>;
  let router: Router;

  beforeEach(async () => {
    authService = jasmine.createSpyObj<AuthService>('AuthService', ['register', 'getSkills']);
    authService.getSkills.and.returnValue(
      of([
        { id: 1, name: 'Python' },
        { id: 2, name: 'Java' },
        { id: 3, name: 'PHP' }
      ])
    );

    await TestBed.configureTestingModule({
      imports: [SignupComponent],
      providers: [provideRouter([]), { provide: AuthService, useValue: authService }]
    }).compileComponents();

    fixture = TestBed.createComponent(SignupComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.returnValue(Promise.resolve(true));
    fixture.detectChanges();
  });

  it('requires basic fields before continuing', () => {
    component.onBasicNext();
    expect(component.basicForm.get('name')?.touched).toBeTrue();
    expect(authService.register).not.toHaveBeenCalled();
  });

  it('moves mentee to skills step after valid basic details', () => {
    component.basicForm.setValue({
      name: 'Test User',
      email: 'test@example.com',
      password: 'Password123!',
      role: 'Mentee'
    });

    component.onBasicNext();

    expect(component.step).toBe(2);
    expect(authService.register).not.toHaveBeenCalled();
  });

  it('registers mentor immediately without skills', () => {
    authService.register.and.returnValue(
      of({ userId: 1, email: 'm@example.com', fullName: 'Mentor', role: 'Mentor', token: 'jwt' })
    );
    component.basicForm.setValue({
      name: 'Mentor Person',
      email: 'm@example.com',
      password: 'Password123!',
      role: 'Mentor'
    });

    component.onBasicNext();

    expect(authService.register).toHaveBeenCalledWith({
      name: 'Mentor Person',
      email: 'm@example.com',
      password: 'Password123!',
      role: 'Mentor',
      skillIds: []
    });
    expect(component.showSuccessModal).toBeTrue();
  });

  it('loads skills when dropdown opens and requires 1-2 selections', () => {
    component.step = 2;
    component.toggleSkillsDropdown();

    expect(authService.getSkills).toHaveBeenCalled();
    component.onSkillsNext();
    expect(component.skillsError).toBe('Select at least one skill.');
    expect(authService.register).not.toHaveBeenCalled();
  });

  it('registers mentee with selected skills and shows success modal', () => {
    authService.register.and.returnValue(
      of({
        userId: 2,
        email: 't@example.com',
        fullName: 'Test User',
        role: 'Mentee',
        token: 'jwt'
      })
    );
    component.basicForm.setValue({
      name: 'Test User',
      email: 't@example.com',
      password: 'Password123!',
      role: 'Mentee'
    });
    component.step = 2;
    component.selectedSkillIds = [1, 2];

    component.onSkillsNext();

    expect(authService.register).toHaveBeenCalledWith(
      jasmine.objectContaining({ skillIds: [1, 2], role: 'Mentee' })
    );
    expect(component.showSuccessModal).toBeTrue();
  });

  it('shows API error message when register fails', () => {
    authService.register.and.returnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: { message: 'An account with this email already exists.' }
          })
      )
    );
    component.basicForm.setValue({
      name: 'Test User',
      email: 't@example.com',
      password: 'Password123!',
      role: 'Mentor'
    });

    component.onBasicNext();

    expect(component.errorMessage).toBe('An account with this email already exists.');
    expect(component.showSuccessModal).toBeFalse();
  });

  it('navigates to dashboard when Continue is clicked', () => {
    component.showSuccessModal = true;
    component.continueToDashboard();
    expect(router.navigate).toHaveBeenCalledWith(['/dashboard']);
  });
});
