export interface LoginResponse {
  userId: number;
  email: string;
  fullName: string;
  role?: string;
  token: string;
  tokenPurpose?: 'access' | 'quiz';
}
