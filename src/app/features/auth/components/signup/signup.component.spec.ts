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
      'verifyMentorCertificate',
      'createOrGetMentorQuiz',
      'submitMentorQuiz',
      'deleteFailedMentorRegistration',
      'getHomeRoute',
      'hasQuizSession'
    ]);
    authService.getHomeRoute.and.returnValue('/mentee/dashboard');
    authService.hasQuizSession.and.returnValue(false);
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
    authService.createOrGetMentorQuiz.and.returnValue(
      of({
        attemptId: 1,
        questions: Array.from({ length: 10 }, (_, i) => ({
          id: i + 1,
          skillName: 'Python',
          questionText: `Q${i + 1}?`,
          options: ['A', 'B', 'C', 'D']
        }))
      })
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
      contactNumber: '9876543210',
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
      contactNumber: '9876543210',
      password: 'Password123!',
      role: 'Mentor'
    });

    component.onBasicNext();

    expect(component.step).toBe(2);
    expect(authService.register).not.toHaveBeenCalled();
  });

  it('requires contact number on basic details', () => {
    component.basicForm.setValue({
      name: 'Test User',
      email: 'test@example.com',
      contactNumber: '',
      password: 'Password123!',
      role: 'Mentee'
    });
    component.basicForm.get('contactNumber')?.markAsTouched();

    expect(component.getContactNumberErrorMessage()).toBe('Contact number is required.');
    component.onBasicNext();
    expect(component.step).toBe(1);
  });

  it('rejects invalid contact numbers', () => {
    const invalidValues = ['123456789', '12345678901', 'abcdefghij', '123 456789', '123-4567890'];
    for (const value of invalidValues) {
      component.basicForm.patchValue({ contactNumber: value });
      component.basicForm.get('contactNumber')?.markAsTouched();
      expect(component.getContactNumberErrorMessage())
        .withContext(value)
        .toBe('Enter a valid 10-digit contact number.');
    }
  });

  it('keeps contact number when moving between signup steps', () => {
    component.basicForm.setValue({
      name: 'Test User',
      email: 'test@example.com',
      contactNumber: '9876543210',
      password: 'Password123!',
      role: 'Mentee'
    });
    component.onBasicNext();
    expect(component.step).toBe(2);
    expect(component.basicForm.get('contactNumber')?.value).toBe('9876543210');
  });

  it('registers mentee with selected skills and shows success modal', () => {
    authService.register.and.returnValue(
      of({
        userId: 2,
        email: 't@example.com',
        fullName: 'Test User',
        role: 'Mentee',
        token: 'jwt',
        tokenPurpose: 'access'
      })
    );
    component.basicForm.setValue({
      name: 'Test User',
      email: 't@example.com',
      contactNumber: '9876543210',
      password: 'Password123!',
      role: 'Mentee'
    });
    component.step = 2;
    component.selectedSkillIds = [1, 2];

    component.onSkillsNext();

    expect(authService.register).toHaveBeenCalledWith(
      jasmine.objectContaining({
        skillIds: [1, 2],
        role: 'Mentee',
        contactNumber: '9876543210'
      })
    );
    expect(component.showSuccessModal).toBeTrue();
  });

  it('loads quiz after mentor registration instead of success modal', () => {
    authService.register.and.returnValue(
      of({
        userId: 1,
        email: 'm@example.com',
        fullName: 'Mentor',
        role: 'Mentor',
        token: 'quiz-jwt',
        tokenPurpose: 'quiz'
      })
    );
    component.basicForm.setValue({
      name: 'Mentor Person',
      email: 'm@example.com',
      contactNumber: '9876543210',
      password: 'Password123!',
      role: 'Mentor'
    });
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
    component.mentorForm.setValue({ yearsOfExperience: 6 });
    component.step = 2;

    component.onMentorSubmit();

    expect(component.step as number).toBe(3);
    expect(component.showSuccessModal).toBeFalse();
    expect(authService.createOrGetMentorQuiz).toHaveBeenCalled();
    expect(component.quizPhase).toBe('ready');
    expect(component.quizQuestions.length).toBe(10);
  });

  it('enables quiz submit only when all answers selected and shows pass result', () => {
    authService.submitMentorQuiz.and.returnValue(
      of({
        percentage: 90,
        passed: true,
        message: 'Congratulations! You passed the skill quiz.',
        token: 'access-jwt',
        tokenPurpose: 'access'
      })
    );
    component.step = 3;
    component.quizPhase = 'ready';
    component.quizQuestions = Array.from({ length: 10 }, (_, i) => ({
      id: i + 1,
      skillName: 'Python',
      questionText: `Q${i + 1}?`,
      options: ['A', 'B', 'C', 'D']
    }));

    expect(component.canSubmitQuiz).toBeFalse();
    component.quizQuestions.forEach((q) => component.selectQuizAnswer(q.id, 'A'));
    expect(component.canSubmitQuiz).toBeTrue();

    component.onQuizSubmit();

    expect(component.quizPassed).toBeTrue();
    expect(component.quizScore).toBe(90);
    expect(component.quizPhase).toBe('result');
  });

  it('shows fail message and Close deletes registration then goes to login', () => {
    authService.submitMentorQuiz.and.returnValue(
      of({
        percentage: 70,
        passed: false,
        message: 'You did not pass the skill quiz.'
      })
    );
    authService.deleteFailedMentorRegistration.and.returnValue(of(void 0));
    component.step = 3;
    component.quizPhase = 'ready';
    component.quizQuestions = Array.from({ length: 10 }, (_, i) => ({
      id: i + 1,
      skillName: 'Python',
      questionText: `Q${i + 1}?`,
      options: ['A', 'B', 'C', 'D']
    }));
    component.quizQuestions.forEach((q) => component.selectQuizAnswer(q.id, 'A'));

    component.onQuizSubmit();
    expect(component.quizPassed).toBeFalse();
    expect(component.quizScore).toBe(70);

    component.closeFailedRegistration();
    expect(authService.deleteFailedMentorRegistration).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });

  it('shows quiz create error without deleting registration', () => {
    authService.createOrGetMentorQuiz.and.returnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: { message: 'Unable to create the quiz. Please try again.' }
          })
      )
    );
    authService.register.and.returnValue(
      of({
        userId: 1,
        email: 'm@example.com',
        fullName: 'Mentor',
        role: 'Mentor',
        token: 'quiz-jwt',
        tokenPurpose: 'quiz'
      })
    );
    component.basicForm.setValue({
      name: 'Mentor Person',
      email: 'm@example.com',
      contactNumber: '9876543210',
      password: 'Password123!',
      role: 'Mentor'
    });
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
    component.mentorForm.setValue({ yearsOfExperience: 6 });
    component.step = 2;

    component.onMentorSubmit();

    expect(component.quizPhase).toBe('error');
    expect(component.quizError).toBe('Unable to create the quiz. Please try again.');
    expect(authService.deleteFailedMentorRegistration).not.toHaveBeenCalled();
  });

  it('navigates to mentee dashboard when Continue is clicked', () => {
    component.showSuccessModal = true;
    component.continueToDashboard();
    expect(router.navigate).toHaveBeenCalledWith(['/mentee/dashboard']);
  });
});
