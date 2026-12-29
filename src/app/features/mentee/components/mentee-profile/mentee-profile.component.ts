import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../../core/services/auth.service';
import { Skill } from '../../../auth/models/skill';
import { MenteeUiConstants } from '../../../../shared/constants/mentee-ui.constants';
import { MenteeProfile } from '../../models/mentee-dashboard';
import { MenteeApiService } from '../../services/mentee-api.service';

@Component({
  selector: 'app-mentee-profile',
  standalone: true,
  templateUrl: './mentee-profile.component.html',
  styleUrl: './mentee-profile.component.css'
})
export class MenteeProfileComponent implements OnInit {
  private readonly menteeApi = inject(MenteeApiService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly ui = MenteeUiConstants;

  profile: MenteeProfile | null = null;
  catalog: Skill[] = [];
  selectedSkillIds: number[] = [];
  draftSkillIds: number[] = [];

  loading = true;
  saving = false;
  editing = false;
  loadError = '';
  saveError = '';
  successMessage = '';
  catalogError = '';

  ngOnInit(): void {
    this.loadProfile();
    this.loadCatalog();
  }

  startEdit(): void {
    this.editing = true;
    this.draftSkillIds = [...this.selectedSkillIds];
    this.saveError = '';
    this.successMessage = '';
  }

  cancelEdit(): void {
    this.editing = false;
    this.draftSkillIds = [...this.selectedSkillIds];
    this.saveError = '';
  }

  toggleSkill(skillId: number): void {
    if (!this.editing || this.saving) {
      return;
    }

    if (this.draftSkillIds.includes(skillId)) {
      this.draftSkillIds = this.draftSkillIds.filter((id) => id !== skillId);
      return;
    }

    if (this.draftSkillIds.length >= this.ui.maxSkills) {
      this.saveError = this.ui.skillsTooMany;
      return;
    }

    this.draftSkillIds = [...this.draftSkillIds, skillId];
    this.saveError = '';
  }

  isSelected(skillId: number): boolean {
    return this.draftSkillIds.includes(skillId);
  }

  save(): void {
    this.saveError = '';
    this.successMessage = '';

    if (this.draftSkillIds.length < this.ui.minSkills) {
      this.saveError = this.ui.skillsRequired;
      return;
    }

    if (this.draftSkillIds.length > this.ui.maxSkills) {
      this.saveError = this.ui.skillsTooMany;
      return;
    }

    if (new Set(this.draftSkillIds).size !== this.draftSkillIds.length) {
      this.saveError = this.ui.skillsDuplicate;
      return;
    }

    this.saving = true;
    this.menteeApi
      .updateSkills({ skillIds: this.draftSkillIds })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (profile) => {
          this.applyProfile(profile);
          this.editing = false;
          this.saving = false;
          this.successMessage = this.ui.skillsSaved;
        },
        error: (error: HttpErrorResponse) => {
          this.saving = false;
          if (error.status === 401 || error.status === 403) {
            this.authService.handleUnauthorized();
            return;
          }
          const body = error.error as { message?: string } | undefined;
          this.saveError = body?.message ?? this.ui.loadFailed;
        }
      });
  }

  private loadProfile(): void {
    this.loading = true;
    this.loadError = '';
    this.menteeApi
      .getProfile()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (profile) => {
          this.applyProfile(profile);
          this.loading = false;
        },
        error: (error: HttpErrorResponse) => {
          this.loading = false;
          if (error.status === 401 || error.status === 403) {
            this.authService.handleUnauthorized();
            return;
          }
          this.loadError = this.ui.loadFailed;
        }
      });
  }

  private loadCatalog(): void {
    this.authService
      .getSkills()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (skills) => {
          this.catalog = skills;
          this.catalogError = '';
        },
        error: () => {
          this.catalogError = this.ui.loadFailed;
        }
      });
  }

  private applyProfile(profile: MenteeProfile): void {
    this.profile = profile;
    this.selectedSkillIds = profile.skills.map((skill) => skill.id);
    this.draftSkillIds = [...this.selectedSkillIds];
  }
}
