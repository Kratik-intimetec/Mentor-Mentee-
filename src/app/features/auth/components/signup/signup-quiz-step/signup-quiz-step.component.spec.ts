import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../../../../core/services/auth.service';
import { SignupQuizStepComponent } from './signup-quiz-step.component';

describe('SignupQuizStepComponent', () => {
  let fixture: ComponentFixture<SignupQuizStepComponent>;
  let component: SignupQuizStepComponent;
  let authService: jasmine.SpyObj<AuthService>;
  let router: Router;

  beforeEach(async () => {
    authService = jasmine.createSpyObj<AuthService>('AuthService', [
      'createOrGetMentorQuiz',
      'submitMentorQuiz',
      'deleteFailedMentorRegistration',
      'getHomeRoute'
    ]);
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
      imports: [SignupQuizStepComponent],
      providers: [provideRouter([]), { provide: AuthService, useValue: authService }]
    }).compileComponents();

    fixture = TestBed.createComponent(SignupQuizStepComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.returnValue(Promise.resolve(true));
  });

  it('loads quiz on init', () => {
    fixture.detectChanges();
    expect(authService.createOrGetMentorQuiz).toHaveBeenCalled();
    expect(component.quizPhase).toBe('ready');
    expect(component.quizQuestions.length).toBe(10);
  });

  it('enables quiz submit only when all answers selected and shows pass result', () => {
    fixture.detectChanges();
    authService.submitMentorQuiz.and.returnValue(
      of({
        percentage: 90,
        passed: true,
        message: 'Congratulations! You passed the skill quiz.',
        token: 'access-jwt',
        tokenPurpose: 'access'
      })
    );

    expect(component.canSubmitQuiz).toBeFalse();
    component.quizQuestions.forEach((q) => component.selectQuizAnswer(q.id, 'A'));
    expect(component.canSubmitQuiz).toBeTrue();

    component.onQuizSubmit();

    expect(component.quizPassed).toBeTrue();
    expect(component.quizScore).toBe(90);
    expect(component.quizPhase).toBe('result');
  });

  it('shows fail message and Close deletes registration then goes to login', () => {
    fixture.detectChanges();
    authService.submitMentorQuiz.and.returnValue(
      of({
        percentage: 70,
        passed: false,
        message: 'You did not pass the skill quiz.'
      })
    );
    authService.deleteFailedMentorRegistration.and.returnValue(of(void 0));
    component.quizQuestions.forEach((q) => component.selectQuizAnswer(q.id, 'A'));

    component.onQuizSubmit();
    expect(component.quizPassed).toBeFalse();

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
    fixture.detectChanges();

    expect(component.quizPhase).toBe('error');
    expect(component.quizError).toContain('Unable to create the quiz');
    expect(authService.deleteFailedMentorRegistration).not.toHaveBeenCalled();
  });
});
