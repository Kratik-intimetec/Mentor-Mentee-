import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { LoginErrorResponse } from '../../models/login-error-response';
import { Skill } from '../../models/skill';

type SignupStep = 1 | 2;
type SignupRole = 'Mentor' | 'Mentee';

@Component({
  selector: 'app-signup',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './signup.component.html',
  styleUrl: './signup.component.css'
})
export class SignupComponent implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly minSkills = 1;
  readonly maxSkills = 2;

  step: SignupStep = 1;
  skills: Skill[] = [];
  selectedSkillIds: number[] = [];
  skillsOpen = false;
  skillsLoaded = false;
  skillsError = '';
  isSubmitting = false;
  errorMessage = '';
  showPassword = false;
  showSuccessModal = false;

  basicForm = this.formBuilder.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
    role: ['Mentee' as SignupRole, Validators.required]
  });

  ngOnInit(): void {
    // Skills load when the mentee opens the dropdown (per product flow).
  }

  get selectedRole(): SignupRole {
    return (this.basicForm.get('role')?.value as SignupRole) ?? 'Mentee';
  }

  get selectedSkillNames(): string {
    if (this.selectedSkillIds.length === 0) {
      return '';
    }
    return this.skills
      .filter((skill) => this.selectedSkillIds.includes(skill.id))
      .map((skill) => skill.name)
      .join(', ');
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  selectRole(role: SignupRole): void {
    this.basicForm.patchValue({ role });
  }

  showBasicError(controlName: 'name' | 'email' | 'password'): boolean {
    const control = this.basicForm.get(controlName);
    return !!control && control.invalid && control.touched;
  }

  getEmailErrorMessage(): string | null {
    const control = this.basicForm.get('email');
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

  onBasicNext(): void {
    this.errorMessage = '';
    if (this.basicForm.invalid) {
      this.basicForm.markAllAsTouched();
      return;
    }

    if (this.selectedRole === 'Mentor') {
      this.submitRegistration([]);
      return;
    }

    this.step = 2;
  }

  goBackToBasic(): void {
    this.step = 1;
    this.errorMessage = '';
    this.skillsError = '';
  }

  toggleSkillsDropdown(): void {
    this.skillsOpen = !this.skillsOpen;
    if (this.skillsOpen && !this.skillsLoaded) {
      this.loadSkills();
    }
  }

  toggleSkill(skillId: number): void {
    this.skillsError = '';
    if (this.selectedSkillIds.includes(skillId)) {
      this.selectedSkillIds = this.selectedSkillIds.filter((id) => id !== skillId);
      return;
    }

    if (this.selectedSkillIds.length >= this.maxSkills) {
      this.skillsError = 'Select at most two skills.';
      return;
    }

    this.selectedSkillIds = [...this.selectedSkillIds, skillId];
  }

  isSkillSelected(skillId: number): boolean {
    return this.selectedSkillIds.includes(skillId);
  }

  onSkillsNext(): void {
    this.errorMessage = '';
    this.skillsError = '';

    if (this.selectedSkillIds.length < this.minSkills) {
      this.skillsError = 'Select at least one skill.';
      return;
    }

    if (this.selectedSkillIds.length > this.maxSkills) {
      this.skillsError = 'Select at most two skills.';
      return;
    }

    this.submitRegistration(this.selectedSkillIds);
  }

  continueToDashboard(): void {
    this.showSuccessModal = false;
    void this.router.navigate(['/dashboard']);
  }

  private loadSkills(): void {
    this.authService
      .getSkills()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (skills) => {
          this.skills = skills;
          this.skillsLoaded = true;
        },
        error: () => {
          this.skillsError = 'Could not load skills. Please try again.';
          this.skillsOpen = false;
        }
      });
  }

  private submitRegistration(skillIds: number[]): void {
    const { name, email, password, role } = this.basicForm.getRawValue();
    this.isSubmitting = true;
    this.errorMessage = '';

    this.authService
      .register({
        name: name ?? '',
        email: email ?? '',
        password: password ?? '',
        role: (role as SignupRole) ?? 'Mentee',
        skillIds
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.isSubmitting = false;
          if (!response.token) {
            this.errorMessage = 'Account created but no authentication token was returned.';
            return;
          }
          this.showSuccessModal = true;
        },
        error: (error) => {
          this.isSubmitting = false;
          const body = error.error as LoginErrorResponse | undefined;
          this.errorMessage = body?.message ?? 'Sign up failed. Please try again.';
        }
      });
  }
}
