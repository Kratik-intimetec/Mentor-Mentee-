import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { MenteeApiService } from '../../services/mentee-api.service';
import { MenteeDashboardComponent } from './mentee-dashboard.component';

describe('MenteeDashboardComponent', () => {
  let fixture: ComponentFixture<MenteeDashboardComponent>;
  let component: MenteeDashboardComponent;
  let menteeApi: jasmine.SpyObj<MenteeApiService>;
  let authService: jasmine.SpyObj<AuthService>;

  beforeEach(async () => {
    menteeApi = jasmine.createSpyObj<MenteeApiService>('MenteeApiService', [
      'getSummary',
      'getRecommendedMentors',
      'getUpcomingSessions'
    ]);
    authService = jasmine.createSpyObj<AuthService>('AuthService', ['handleUnauthorized']);

    menteeApi.getSummary.and.returnValue(
      of({
        name: 'Yashank Patel',
        role: 'Mentee',
        upcomingSessionCount: 0,
        currentMentorName: null
      })
    );
    menteeApi.getRecommendedMentors.and.returnValue(of([]));
    menteeApi.getUpcomingSessions.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [MenteeDashboardComponent],
      providers: [
        provideRouter([]),
        { provide: MenteeApiService, useValue: menteeApi },
        { provide: AuthService, useValue: authService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MenteeDashboardComponent);
    component = fixture.componentInstance;
  });

  it('renders empty states independently', () => {
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Welcome back, Yashank!');
    expect(text).toContain('No mentor assigned yet');
    expect(text).toContain('No recommended mentors yet');
    expect(text).toContain('No upcoming sessions');
  });

  it('View All navigates to My Mentorships', () => {
    fixture.detectChanges();
    const link = fixture.nativeElement.querySelector(
      'a.view-all[href="/mentee/mentorships"], a.view-all'
    ) as HTMLAnchorElement;
    expect(link).not.toBeNull();
    expect(link.getAttribute('href') || link.getAttribute('ng-reflect-router-link')).toContain(
      'mentorships'
    );
  });

  it('shows Your Mentor name from summary', () => {
    menteeApi.getSummary.and.returnValue(
      of({
        name: 'Yashank Patel',
        role: 'Mentee',
        upcomingSessionCount: 1,
        currentMentorName: 'Sarah Miller'
      })
    );
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Sarah Miller');
  });

  it('shows Join Meeting only when a meeting link exists', () => {
    menteeApi.getUpcomingSessions.and.returnValue(
      of([
        {
          id: 1,
          title: 'Mentorship Session',
          startsAtUtc: new Date().toISOString(),
          durationMinutes: 30,
          mentorName: 'Sarah Miller',
          meetingLink: 'https://meet.example/1'
        },
        {
          id: 2,
          title: 'No Link Session',
          startsAtUtc: new Date().toISOString(),
          durationMinutes: 30,
          mentorName: 'Sarah Miller',
          meetingLink: null
        }
      ])
    );

    fixture.detectChanges();
    const joins = fixture.nativeElement.querySelectorAll('a.join-btn');
    expect(joins.length).toBe(1);
    expect(joins[0].getAttribute('href')).toBe('https://meet.example/1');
  });

  it('handles 401 by clearing the session', () => {
    menteeApi.getSummary.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 401 }))
    );

    fixture.detectChanges();
    expect(authService.handleUnauthorized).toHaveBeenCalled();
  });

  it('keeps mentor and session sections independent when summary fails', () => {
    menteeApi.getSummary.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 500 }))
    );
    menteeApi.getRecommendedMentors.and.returnValue(
      of([{ userId: 9, name: 'Ada', skills: ['Python'], yearsOfExperience: 6, rating: 3 }])
    );

    fixture.detectChanges();
    expect(component.summaryState).toBe('error');
    expect(component.mentorsState).toBe('ready');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Ada');
  });
});
