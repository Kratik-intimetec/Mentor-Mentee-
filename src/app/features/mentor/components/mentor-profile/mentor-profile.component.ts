import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../../core/services/auth.service';
import { Skill } from '../../../auth/models/skill';
import { MentorUiConstants } from '../../../../shared/constants/mentor-ui.constants';
import { MentorProfile } from '../../models/mentor-dashboard';
import { MentorApiService } from '../../services/mentor-api.service';

type CertificateStatus = 'idle' | 'verifying' | 'verified' | 'error';

interface EditableSkill {
  name: string;
  isExisting: boolean;
  uploadId: string | null;
  status: CertificateStatus;
  message: string;
  fileName: string;
  certificateId: number | null;
}

@Component({
  selector: 'app-mentor-profile',
  standalone: true,
  templateUrl: './mentor-profile.component.html',
  styleUrl: './mentor-profile.component.css'
})
export class MentorProfileComponent implements OnInit {
  private readonly mentorApi = inject(MentorApiService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly ui = MentorUiConstants;

  profile: MentorProfile | null = null;
  catalog: Skill[] = [];
  draftSkills: EditableSkill[] = [];

  loading = true;
  saving = false;
  editing = false;
  loadError = '';
  saveError = '';
  successMessage = '';
  catalogError = '';
  customSkillDraft = '';
  showCustomSkillInput = false;

  ngOnInit(): void {
    this.loadProfile();
    this.loadCatalog();
  }

  startEdit(): void {
    if (!this.profile) {
      return;
    }
    this.editing = true;
    this.saveError = '';
    this.successMessage = '';
    this.draftSkills = this.profile.skills.map((name) => {
      const cert = this.profile!.certificates.find(
        (c) => this.normalizeKey(c.skillName) === this.normalizeKey(name)
      );
      return {
        name,
        isExisting: true,
        uploadId: null,
        status: 'verified' as CertificateStatus,
        message: '',
        fileName: cert?.fileName ?? '',
        certificateId: cert?.id ?? null
      };
    });
  }

  cancelEdit(): void {
    this.editing = false;
    this.draftSkills = [];
    this.saveError = '';
    this.showCustomSkillInput = false;
  }

  isSelected(skillName: string): boolean {
    return this.draftSkills.some((s) => this.normalizeKey(s.name) === this.normalizeKey(skillName));
  }

  toggleCatalogSkill(skillName: string): void {
    if (!this.editing || this.saving) {
      return;
    }
    this.saveError = '';
    if (this.isSelected(skillName)) {
      this.removeSkill(skillName);
      return;
    }
    this.draftSkills = [
      ...this.draftSkills,
      {
        name: skillName,
        isExisting: false,
        uploadId: null,
        status: 'idle',
        message: '',
        fileName: '',
        certificateId: null
      }
    ];
  }

  onOtherSelected(): void {
    this.showCustomSkillInput = true;
  }

  addCustomSkill(): void {
    const name = this.customSkillDraft.trim().replace(/\s+/g, ' ');
    if (!name) {
      this.saveError = this.ui.skillsRequired;
      return;
    }
    if (this.normalizeKey(name) === this.normalizeKey(this.ui.otherOption)) {
      this.saveError = this.ui.skillsDuplicate;
      return;
    }
    if (this.isSelected(name)) {
      this.saveError = this.ui.skillsDuplicate;
      return;
    }
    this.draftSkills = [
      ...this.draftSkills,
      {
        name,
        isExisting: false,
        uploadId: null,
        status: 'idle',
        message: '',
        fileName: '',
        certificateId: null
      }
    ];
    this.customSkillDraft = '';
    this.showCustomSkillInput = false;
    this.saveError = '';
  }

  removeSkill(skillName: string): void {
    this.draftSkills = this.draftSkills.filter(
      (s) => this.normalizeKey(s.name) !== this.normalizeKey(skillName)
    );
  }

  onCertificateSelected(skillName: string, event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) {
      return;
    }

    const skill = this.draftSkills.find(
      (s) => this.normalizeKey(s.name) === this.normalizeKey(skillName)
    );
    if (!skill || skill.isExisting) {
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
            skill.message = this.ui.newSkillNeedsCertificate;
            return;
          }
          skill.status = 'verified';
          skill.uploadId = response.uploadId;
          skill.message = '';
        },
        error: (error: HttpErrorResponse) => {
          skill.status = 'error';
          skill.uploadId = null;
          const body = error.error as { message?: string } | undefined;
          skill.message = body?.message ?? this.ui.newSkillNeedsCertificate;
        }
      });
  }

  openCertificate(certificateId: number): void {
    this.mentorApi
      .downloadCertificate(certificateId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (blob) => {
          const url = URL.createObjectURL(blob);
          window.open(url, '_blank', 'noopener,noreferrer');
          window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
        },
        error: (error: HttpErrorResponse) => {
          if (error.status === 401 || error.status === 403) {
            this.authService.handleUnauthorized();
            return;
          }
          this.saveError = this.ui.loadFailed;
        }
      });
  }

  save(): void {
    this.saveError = '';
    this.successMessage = '';

    if (this.draftSkills.length < 1) {
      this.saveError = this.ui.skillsRequired;
      return;
    }

    const keys = this.draftSkills.map((s) => this.normalizeKey(s.name));
    if (new Set(keys).size !== keys.length) {
      this.saveError = this.ui.skillsDuplicate;
      return;
    }

    const newSkills = this.draftSkills.filter((s) => !s.isExisting);
    if (newSkills.some((s) => s.status !== 'verified' || !s.uploadId)) {
      this.saveError = this.ui.newSkillNeedsCertificate;
      return;
    }

    this.saving = true;
    this.mentorApi
      .updateSkills({
        skills: this.draftSkills.map((s) => s.name),
        certificateUploadIds: newSkills.map((s) => s.uploadId!)
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (profile) => {
          this.profile = profile;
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
    this.mentorApi
      .getProfile()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (profile) => {
          this.profile = profile;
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
      .getMentorSkills()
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

  private normalizeKey(value: string): string {
    return value.trim().replace(/\s+/g, ' ').toLowerCase();
  }
}
