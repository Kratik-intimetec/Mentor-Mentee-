import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { MenteeApiService } from '../../services/mentee-api.service';
import { MenteeMentorshipsComponent } from './mentee-mentorships.component';

describe('MenteeMentorshipsComponent', () => {
  let fixture: ComponentFixture<MenteeMentorshipsComponent>;
  let component: MenteeMentorshipsComponent;
  let menteeApi: jasmine.SpyObj<MenteeApiService>;

  beforeEach(async () => {
    menteeApi = jasmine.createSpyObj<MenteeApiService>('MenteeApiService', [
      'getMentors',
      'createMentorshipRequest'
    ]);
    menteeApi.getMentors.and.returnValue(
      of([
        {
          userId: 1,
          name: 'Ada Lovelace',
          skills: ['Python'],
          yearsOfExperience: 8,
          rating: 3,
          requestState: 'None',
          canSendRequest: true
        },
        {
          userId: 2,
          name: 'Grace Hopper',
          skills: ['Python'],
          yearsOfExperience: 6,
          rating: 3,
          requestState: 'Pending',
          canSendRequest: false
        },
        {
          userId: 3,
          name: 'Your Mentor',
          skills: ['Python'],
          yearsOfExperience: 5,
          rating: 3,
          requestState: 'YourMentor',
          canSendRequest: false
        }
      ])
    );

    await TestBed.configureTestingModule({
      imports: [MenteeMentorshipsComponent],
      providers: [
        { provide: MenteeApiService, useValue: menteeApi },
        {
          provide: AuthService,
          useValue: jasmine.createSpyObj('AuthService', ['handleUnauthorized'])
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MenteeMentorshipsComponent);
    component = fixture.componentInstance;
  });

  it('renders button states for send, pending and your mentor', () => {
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Send Request');
    expect(text).toContain('Request Sent');
    expect(text).toContain('Your Mentor');
  });

  it('sends a mentorship request', () => {
    menteeApi.createMentorshipRequest.and.returnValue(
      of({ requestId: 9, requestState: 'Pending' })
    );
    fixture.detectChanges();
    component.sendRequest(component.mentors[0]);
    expect(menteeApi.createMentorshipRequest).toHaveBeenCalledWith({ mentorUserId: 1 });
  });

  it('handles unauthorized on load', () => {
    const auth = TestBed.inject(AuthService) as jasmine.SpyObj<AuthService>;
    menteeApi.getMentors.and.returnValue(throwError(() => new HttpErrorResponse({ status: 403 })));
    fixture.detectChanges();
    expect(auth.handleUnauthorized).toHaveBeenCalled();
  });
});
