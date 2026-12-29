import { Component, DestroyRef, OnInit, inject, output } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { AuthService } from '../../../../../core/services/auth.service';
import { LoginErrorResponse } from '../../../models/login-error-response';
import { QuizQuestion } from '../../../models/mentor-quiz';

type QuizPhase = 'loading' | 'ready' | 'result' | 'error';

@Component({
  selector: 'app-signup-quiz-step',
  standalone: true,
  templateUrl: './signup-quiz-step.component.html',
  styleUrl: './signup-quiz-step.component.css'
})
export class SignupQuizStepComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly completed = output<void>();

  quizPhase: QuizPhase = 'loading';
  quizQuestions: QuizQuestion[] = [];
  quizAnswers: Record<number, string> = {};
  quizScore: number | null = null;
  quizPassed = false;
  quizMessage = '';
  quizError = '';
  isSubmitting = false;
  isClosingRegistration = false;

  ngOnInit(): void {
    this.loadQuiz();
  }

  get canSubmitQuiz(): boolean {
    return (
      this.quizPhase === 'ready' &&
      this.quizQuestions.length > 0 &&
      this.quizQuestions.every((q) => !!this.quizAnswers[q.id]) &&
      !this.isSubmitting
    );
  }

  selectQuizAnswer(questionId: number, option: string): void {
    this.quizAnswers = { ...this.quizAnswers, [questionId]: option };
  }

  onQuizSubmit(): void {
    if (!this.canSubmitQuiz) {
      return;
    }

    this.isSubmitting = true;
    this.quizError = '';
    this.authService
      .submitMentorQuiz({
        answers: this.quizQuestions.map((q) => ({
          questionId: q.id,
          selectedOption: this.quizAnswers[q.id]
        }))
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.isSubmitting = false;
          this.quizPhase = 'result';
          this.quizScore = result.percentage;
          this.quizPassed = result.passed;
          this.quizMessage = result.message;
        },
        error: (error) => {
          this.isSubmitting = false;
          const body = error.error as LoginErrorResponse | undefined;
          this.quizError = body?.message ?? 'Could not submit the quiz. Please try again.';
        }
      });
  }

  retryLoadQuiz(): void {
    this.loadQuiz();
  }

  closeFailedRegistration(): void {
    this.isClosingRegistration = true;
    this.quizError = '';
    this.authService
      .deleteFailedMentorRegistration()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isClosingRegistration = false;
          void this.router.navigate(['/login']);
        },
        error: (error) => {
          this.isClosingRegistration = false;
          const body = error.error as LoginErrorResponse | undefined;
          this.quizError = body?.message ?? 'Could not delete your registration. Please try again.';
        }
      });
  }

  continueToDashboard(): void {
    this.completed.emit();
  }

  private loadQuiz(): void {
    this.quizPhase = 'loading';
    this.quizError = '';
    this.authService
      .createOrGetMentorQuiz()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (quiz) => {
          this.quizQuestions = quiz.questions;
          this.quizAnswers = {};
          this.quizPhase = 'ready';
        },
        error: (error) => {
          const body = error.error as LoginErrorResponse | undefined;
          this.quizPhase = 'error';
          this.quizError = body?.message ?? 'Unable to create the quiz. Please try again.';
        }
      });
  }
}
