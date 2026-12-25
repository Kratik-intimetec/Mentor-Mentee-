import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { MentorApiService } from '../../services/mentor-api.service';
import { MentorProfileComponent } from './mentor-profile.component';

describe('MentorProfileComponent', () => {
  let fixture: ComponentFixture<MentorProfileComponent>;
  let component: MentorProfileComponent;
  let mentorApi: jasmine.SpyObj<MentorApiService>;
  let authService: jasmine.SpyObj<AuthService>;

  beforeEach(async () => {
    mentorApi = jasmine.createSpyObj<MentorApiService>('MentorApiService', [
      'getProfile',
      'updateSkills',
      'downloadCertificate'
    ]);
    authService = jasmine.createSpyObj<AuthService>('AuthService', [
      'getMentorSkills',
      'verifyMentorCertificate',
      'handleUnauthorized'
    ]);

    mentorApi.getProfile.and.returnValue(
      of({
        userId: 1,
        name: 'Sarah Miller',
        email: 'sarah@example.com',
        contactNumber: '9876543210',
        skills: ['Python'],
        yearsOfExperience: 8,
        certificates: [{ id: 1, skillName: 'Python', fileName: 'python.pdf' }]
      })
    );
    authService.getMentorSkills.and.returnValue(of([{ id: 1, name: 'Python' }, { id: 2, name: 'Java' }]));

    await TestBed.configureTestingModule({
      imports: [MentorProfileComponent],
      providers: [
        { provide: MentorApiService, useValue: mentorApi },
        { provide: AuthService, useValue: authService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MentorProfileComponent);
    component = fixture.componentInstance;
  });

  it('loads profile details', () => {
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Sarah Miller');
    expect(text).toContain('9876543210');
    expect(text).toContain('Python');
    expect(text).toContain('8');
    expect(text).not.toContain('Role');
  });

  it('shows Not provided when contact number is missing', () => {
    mentorApi.getProfile.and.returnValue(
      of({
        userId: 1,
        name: 'Sarah Miller',
        email: 'sarah@example.com',
        contactNumber: null,
        skills: ['Python'],
        yearsOfExperience: 8,
        certificates: []
      })
    );
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Not provided');
  });

  it('blocks save when removing all skills', () => {
    fixture.detectChanges();
    component.startEdit();
    component.draftSkills = [];
    component.save();
    expect(component.saveError).toContain('at least one');
    expect(mentorApi.updateSkills).not.toHaveBeenCalled();
  });

  it('blocks save when new skill has no verified certificate', () => {
    fixture.detectChanges();
    component.startEdit();
    component.toggleCatalogSkill('Java');
    component.save();
    expect(component.saveError).toContain('certificate');
    expect(mentorApi.updateSkills).not.toHaveBeenCalled();
  });

  it('saves skills with upload ids for new skills', () => {
    mentorApi.updateSkills.and.returnValue(
      of({
        userId: 1,
        name: 'Sarah Miller',
        email: 'sarah@example.com',
        contactNumber: '9876543210',
        skills: ['Python', 'Java'],
        yearsOfExperience: 8,
        certificates: []
      })
    );
    fixture.detectChanges();
    component.startEdit();
    component.toggleCatalogSkill('Java');
    component.draftSkills[1].status = 'verified';
    component.draftSkills[1].uploadId = '11111111-1111-1111-1111-111111111111';
    component.save();

    expect(mentorApi.updateSkills).toHaveBeenCalledWith({
      skills: ['Python', 'Java'],
      certificateUploadIds: ['11111111-1111-1111-1111-111111111111']
    });
    expect(component.successMessage).toContain('updated');
  });

  it('handles unauthorized on load', () => {
    mentorApi.getProfile.and.returnValue(throwError(() => new HttpErrorResponse({ status: 403 })));
    fixture.detectChanges();
    expect(authService.handleUnauthorized).toHaveBeenCalled();
  });
});
