export interface RegisterRequest {
  name: string;
  email: string;
  contactNumber: string;
  password: string;
  role: 'Mentor' | 'Mentee';
  skillIds: number[];
  skills?: string[];
  certificateUploadIds?: string[];
  yearsOfExperience?: number | null;
}
