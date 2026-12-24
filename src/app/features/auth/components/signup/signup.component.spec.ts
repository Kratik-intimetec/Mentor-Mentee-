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
    authService = jasmine.createSpyObj<AuthService>('AuthService', [
      'register',
      'getSkills',
      'getMentorSkills',
      'verifyMentorCertificate'
    ]);
    authService.getSkills.and.returnValue(
      of([
        { id: 1, name: 'Python' },
        { id: 2, name: 'Java' },
        { id: 3, name: 'PHP' }
      ])
    );
    authService.getMentorSkills.and.returnValue(
      of([
        { id: 1, name: 'Python' },
        { id: 2, name: 'Java' },
        { id: 3, name: 'React.js' }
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

  it('moves mentor to skills step instead of registering immediately', () => {
    component.basicForm.setValue({
      name: 'Mentor Person',
      email: 'm@example.com',
      password: 'Password123!',
      role: 'Mentor'
    });

    component.onBasicNext();

    expect(component.step).toBe(2);
    expect(authService.register).not.toHaveBeenCalled();
  });

  it('loads mentee skills when dropdown opens and requires 1-2 selections', () => {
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

  it('adds and removes mentor skills including custom Other', () => {
    component.basicForm.setValue({
      name: 'Mentor Person',
      email: 'm@example.com',
      password: 'Password123!',
      role: 'Mentor'
    });
    component.step = 2;
    component.toggleMentorSkillsDropdown();
    component.toggleMentorCatalogSkill('Python');
    component.onOtherSelected();
    component.customSkillDraft = 'Kotlin';
    component.addCustomMentorSkill();

    expect(component.selectedMentorSkills.map((s) => s.name)).toEqual(['Python', 'Kotlin']);

    component.removeMentorSkill('Python');
    expect(component.selectedMentorSkills.map((s) => s.name)).toEqual(['Kotlin']);
    expect(component.selectedMentorSkills.length).toBe(1);
  });

  it('rejects duplicate mentor skills ignoring case and spaces', () => {
    component.toggleMentorCatalogSkill('Python');
    component.customSkillDraft = ' python ';
    component.addCustomMentorSkill();

    expect(component.mentorSkillsError).toBe('Skill selections must be unique.');
    expect(component.selectedMentorSkills.length).toBe(1);
  });

  it('creates an upload block per skill and verifies certificates before submit', () => {
    authService.verifyMentorCertificate.and.returnValue(
      of({ uploadId: '11111111-1111-1111-1111-111111111111', verified: true, message: '' })
    );
    authService.register.and.returnValue(
      of({ userId: 1, email: 'm@example.com', fullName: 'Mentor', role: 'Mentor', token: 'jwt' })
    );

    component.basicForm.setValue({
      name: 'Mentor Person',
      email: 'm@example.com',
      password: 'Password123!',
      role: 'Mentor'
    });
    component.step = 2;
    component.toggleMentorCatalogSkill('Python');
    component.mentorForm.setValue({ yearsOfExperience: 6 });

    const file = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], 'python.png', {
      type: 'image/png'
    });
    const input = document.createElement('input');
    Object.defineProperty(input, 'files', { value: [file] });

    component.onCertificateSelected('Python', { target: input } as unknown as Event);

    expect(authService.verifyMentorCertificate).toHaveBeenCalled();
    expect(component.selectedMentorSkills[0].status).toBe('verified');
    expect(component.canSubmitMentor).toBeTrue();

    component.onMentorSubmit();
    expect(authService.register).toHaveBeenCalledWith(
      jasmine.objectContaining({
        role: 'Mentor',
        skills: ['Python'],
        certificateUploadIds: ['11111111-1111-1111-1111-111111111111'],
        yearsOfExperience: 6,
        skillIds: []
      })
    );
  });

  it('blocks mentor submit when experience is 5 or less', () => {
    component.selectedMentorSkills = [
      {
        name: 'Python',
        isCustom: false,
        uploadId: '11111111-1111-1111-1111-111111111111',
        status: 'verified',
        message: '',
        fileName: 'python.pdf'
      }
    ];
    component.mentorForm.setValue({ yearsOfExperience: 5 });
    component.mentorForm.markAllAsTouched();

    expect(component.canSubmitMentor).toBeFalse();
    expect(component.getExperienceErrorMessage()).toBe('Experience must be more than 5 years.');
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
      role: 'Mentee'
    });
    component.step = 2;
    component.selectedSkillIds = [1];

    component.onSkillsNext();

    expect(component.errorMessage).toBe('An account with this email already exists.');
    expect(component.showSuccessModal).toBeFalse();
  });

  it('navigates to dashboard when Continue is clicked', () => {
    component.showSuccessModal = true;
    component.continueToDashboard();
    expect(router.navigate).toHaveBeenCalledWith(['/dashboard']);
  });
});
