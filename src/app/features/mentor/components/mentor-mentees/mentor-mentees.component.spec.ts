import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { MentorApiService } from '../../services/mentor-api.service';
import { MentorMenteesComponent } from './mentor-mentees.component';

describe('MentorMenteesComponent', () => {
  let fixture: ComponentFixture<MentorMenteesComponent>;
  let mentorApi: jasmine.SpyObj<MentorApiService>;
  let authService: jasmine.SpyObj<AuthService>;

  beforeEach(async () => {
    mentorApi = jasmine.createSpyObj<MentorApiService>('MentorApiService', ['getMentees']);
    authService = jasmine.createSpyObj<AuthService>('AuthService', ['handleUnauthorized']);
    mentorApi.getMentees.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [MentorMenteesComponent],
      providers: [
        { provide: MentorApiService, useValue: mentorApi },
        { provide: AuthService, useValue: authService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MentorMenteesComponent);
  });

  it('renders empty state', () => {
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('My mentees');
    expect(text).toContain('No mentees yet');
  });

  it('renders accepted mentees', () => {
    mentorApi.getMentees.and.returnValue(
      of([{ menteeUserId: 20, name: 'Yash Gupta', email: 'yash@example.com', skills: ['Python'] }])
    );
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Yash Gupta');
    expect(text).toContain('Python');
    expect(text).toContain('Active');
  });

  it('handles 401', () => {
    mentorApi.getMentees.and.returnValue(throwError(() => new HttpErrorResponse({ status: 401 })));
    fixture.detectChanges();
    expect(authService.handleUnauthorized).toHaveBeenCalled();
  });
});
