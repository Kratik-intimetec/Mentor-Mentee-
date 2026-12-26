export interface QuizQuestion {
  id: number;
  skillName: string;
  questionText: string;
  options: string[];
}

export interface MentorQuizResponse {
  attemptId: number;
  questions: QuizQuestion[];
}

export interface MentorQuizSubmitRequest {
  answers: { questionId: number; selectedOption: string }[];
}

export interface MentorQuizSubmitResponse {
  percentage: number;
  passed: boolean;
  message: string;
  token?: string | null;
  tokenPurpose?: string | null;
}
