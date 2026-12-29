import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { AuthUiConstants } from '../../../../shared/constants/auth-ui.constants';
import { LoginErrorResponse } from '../../models/login-error-response';
import { RegisterRequest } from '../../models/register-request';
import { Skill } from '../../models/skill';
import { SignupQuizStepComponent } from './signup-quiz-step/signup-quiz-step.component';

type SignupStep = 1 | 2 | 3;
type SignupRole = 'Mentor' | 'Mentee';
type CertificateStatus = 'idle' | 'verifying' | 'verified' | 'error';

interface MentorSkillSelection {
  name: string;
  isCustom: boolean;
  uploadId: string | null;
  status: CertificateStatus;
  message: string;
  fileName: string;
}

const OTHER_OPTION = 'Other';

@Component({
  selector: 'app-signup',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, SignupQuizStepComponent],
  templateUrl: './signup.component.html',
  styleUrl: './signup.component.css'
})
export class SignupComponent implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly ui = AuthUiConstants;
  readonly minSkills = 1;
  readonly maxSkills = 2;
  readonly otherOption = OTHER_OPTION;
  readonly minMentorExperienceExclusive = 5;

  step: SignupStep = 1;
  skills: Skill[] = [];
  mentorSkills: Skill[] = [];
  selectedSkillIds: number[] = [];
  selectedMentorSkills: MentorSkillSelection[] = [];
  skillsOpen = false;
  mentorSkillsOpen = false;
  skillsLoaded = false;
  mentorSkillsLoaded = false;
  skillsError = '';
  mentorSkillsError = '';
  customSkillDraft = '';
  showCustomSkillInput = false;
  isSubmitting = false;
  errorMessage = '';
  showPassword = false;
  showSuccessModal = false;

  basicForm = this.formBuilder.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    contactNumber: [
      '',
      [Validators.required, Validators.pattern(AuthUiConstants.contactNumberPattern)]
    ],
    password: ['', [Validators.required, Validators.minLength(AuthUiConstants.passwordMinLength)]],
    role: ['Mentee' as SignupRole, Validators.required]
  });

  mentorForm = this.formBuilder.group({
    yearsOfExperience: [
      null as number | null,
      [Validators.required, Validators.min(this.minMentorExperienceExclusive + 1)]
    ]
  });

  ngOnInit(): void {
    if (this.authService.hasQuizSession()) {
      this.step = 3;
      // Quiz tokens are mentor onboarding; sync role from the token for step labels.
      this.basicForm.patchValue({ role: this.authService.getRole() ?? 'Mentor' });
    }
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

  get selectedMentorSkillNames(): string {
    return this.selectedMentorSkills.map((skill) => skill.name).join(', ');
  }

  get canSubmitMentor(): boolean {
    const years = this.mentorForm.get('yearsOfExperience')?.value;
    const experienceValid =
      years != null && years > this.minMentorExperienceExclusive && this.mentorForm.valid;
    return (
      experienceValid &&
      this.selectedMentorSkills.length >= 1 &&
      this.selectedMentorSkills.every((skill) => skill.status === 'verified' && !!skill.uploadId) &&
      !this.isSubmitting
    );
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  selectRole(role: SignupRole): void {
    this.basicForm.patchValue({ role });
  }

  showBasicError(controlName: 'name' | 'email' | 'contactNumber' | 'password'): boolean {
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

  getContactNumberErrorMessage(): string | null {
    const control = this.basicForm.get('contactNumber');
    if (!control || !control.touched || control.valid) {
      return null;
    }
    if (control.hasError('required')) {
      return this.ui.contactNumberRequired;
    }
    if (control.hasError('pattern')) {
      return this.ui.contactNumberInvalid;
    }
    return null;
  }

  getExperienceErrorMessage(): string | null {
    const control = this.mentorForm.get('yearsOfExperience');
    if (!control || !control.touched) {
      return null;
    }
    if (control.hasError('required') || control.hasError('min')) {
      return 'Experience must be more than 5 years.';
    }
    return null;
  }

  onBasicNext(): void {
    this.errorMessage = '';
    if (this.basicForm.invalid) {
      this.basicForm.markAllAsTouched();
      return;
    }

    this.step = 2;
  }

  goBackToBasic(): void {
    this.step = 1;
    this.errorMessage = '';
    this.skillsError = '';
    this.mentorSkillsError = '';
  }

  toggleSkillsDropdown(): void {
    this.skillsOpen = !this.skillsOpen;
    if (this.skillsOpen && !this.skillsLoaded) {
      this.loadSkills();
    }
  }

  toggleMentorSkillsDropdown(): void {
    this.mentorSkillsOpen = !this.mentorSkillsOpen;
    if (this.mentorSkillsOpen && !this.mentorSkillsLoaded) {
      this.loadMentorSkills();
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

  isMentorSkillSelected(skillName: string): boolean {
    return this.selectedMentorSkills.some(
      (skill) => this.normalizeSkillKey(skill.name) === this.normalizeSkillKey(skillName)
    );
  }

  toggleMentorCatalogSkill(skillName: string): void {
    this.mentorSkillsError = '';
    this.showCustomSkillInput = false;

    if (this.isMentorSkillSelected(skillName)) {
      this.removeMentorSkill(skillName);
      return;
    }

    this.addMentorSkill(skillName, false);
    this.mentorSkillsOpen = false;
  }

  onOtherSelected(): void {
    this.mentorSkillsError = '';
    this.showCustomSkillInput = true;
    this.mentorSkillsOpen = false;
  }

  addCustomMentorSkill(): void {
    this.mentorSkillsError = '';
    const name = this.customSkillDraft.trim();
    if (!name) {
      this.mentorSkillsError = 'Enter a skill name.';
      return;
    }

    if (this.normalizeSkillKey(name) === this.normalizeSkillKey(OTHER_OPTION)) {
      this.mentorSkillsError = 'Enter a specific skill name.';
      return;
    }

    if (!this.addMentorSkill(name, true)) {
      return;
    }

    this.customSkillDraft = '';
    this.showCustomSkillInput = false;
  }

  removeMentorSkill(skillName: string): void {
    this.selectedMentorSkills = this.selectedMentorSkills.filter(
      (skill) => this.normalizeSkillKey(skill.name) !== this.normalizeSkillKey(skillName)
    );
  }

  onCertificateSelected(skillName: string, event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';

    if (!file) {
      return;
    }

    const skill = this.selectedMentorSkills.find(
      (item) => this.normalizeSkillKey(item.name) === this.normalizeSkillKey(skillName)
    );
    if (!skill) {
      return;
    }

    skill.status = 'verifying';
    skill.message = '';
    skill.fileName = file.name;
    skill.uploadId = null;

    this.authService
      .verifyMentorCertificate(file, skill.name)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          if (response.verified !== true || !response.uploadId) {
            skill.status = 'error';
            skill.uploadId = null;
            skill.message = 'Please upload the correct certificate.';
            return;
          }
          skill.status = 'verified';
          skill.uploadId = response.uploadId;
          skill.message = '';
        },
        error: (error) => {
          skill.status = 'error';
          skill.uploadId = null;
          const body = error.error as LoginErrorResponse | undefined;
          skill.message = body?.message ?? 'Please upload the correct certificate.';
        }
      });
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

    this.submitRegistration({
      skillIds: this.selectedSkillIds
    });
  }

  onMentorSubmit(): void {
    this.errorMessage = '';
    this.mentorSkillsError = '';
    this.mentorForm.markAllAsTouched();

    if (this.selectedMentorSkills.length < 1) {
      this.mentorSkillsError = 'Select at least one skill.';
      return;
    }

    if (!this.canSubmitMentor) {
      return;
    }

    const years = this.mentorForm.get('yearsOfExperience')?.value;
    this.submitRegistration({
      skillIds: [],
      skills: this.selectedMentorSkills.map((skill) => skill.name),
      certificateUploadIds: this.selectedMentorSkills.map((skill) => skill.uploadId!),
      yearsOfExperience: years
    });
  }

  continueToDashboard(): void {
    this.showSuccessModal = false;
    void this.router.navigate([this.authService.getHomeRoute()]);
  }

  private addMentorSkill(skillName: string, isCustom: boolean): boolean {
    const normalized = skillName.trim().replace(/\s+/g, ' ');
    if (!normalized) {
      this.mentorSkillsError = 'Enter a skill name.';
      return false;
    }

    if (this.isMentorSkillSelected(normalized)) {
      this.mentorSkillsError = 'Skill selections must be unique.';
      return false;
    }

    this.selectedMentorSkills = [
      ...this.selectedMentorSkills,
      {
        name: normalized,
        isCustom,
        uploadId: null,
        status: 'idle',
        message: '',
        fileName: ''
      }
    ];
    return true;
  }

  private normalizeSkillKey(skillName: string): string {
    return skillName.trim().replace(/\s+/g, ' ').toLowerCase();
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

  private loadMentorSkills(): void {
    this.authService
      .getMentorSkills()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (skills) => {
          this.mentorSkills = skills;
          this.mentorSkillsLoaded = true;
        },
        error: () => {
          this.mentorSkillsError = 'Could not load skills. Please try again.';
          this.mentorSkillsOpen = false;
        }
      });
  }

  private submitRegistration(extra: Partial<RegisterRequest>): void {
    const { name, email, contactNumber, password, role } = this.basicForm.getRawValue();
    this.isSubmitting = true;
    this.errorMessage = '';

    this.authService
      .register({
        name: name ?? '',
        email: email ?? '',
        contactNumber: contactNumber ?? '',
        password: password ?? '',
        role: (role as SignupRole) ?? 'Mentee',
        skillIds: extra.skillIds ?? [],
        skills: extra.skills,
        certificateUploadIds: extra.certificateUploadIds,
        yearsOfExperience: extra.yearsOfExperience
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.isSubmitting = false;
          if (!response.token) {
            this.errorMessage = 'Account created but no authentication token was returned.';
            return;
          }

          if ((role as SignupRole) === 'Mentor' || response.tokenPurpose === 'quiz') {
            this.step = 3;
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
