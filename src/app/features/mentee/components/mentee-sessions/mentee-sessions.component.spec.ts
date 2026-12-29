import { HttpErrorResponse } from '@angular/common/http';
import {
  ComponentFixture,
  TestBed,
  discardPeriodicTasks,
  fakeAsync,
  tick
} from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { AppConstants } from '../../../../shared/constants/app.constants';
import { MenteeApiService } from '../../services/mentee-api.service';
import { MenteeSessionsComponent } from './mentee-sessions.component';

describe('MenteeSessionsComponent', () => {
  let fixture: ComponentFixture<MenteeSessionsComponent>;
  let menteeApi: jasmine.SpyObj<MenteeApiService>;
  let authService: jasmine.SpyObj<AuthService>;

  const onlineNow = {
    id: 1,
    topic: 'Career chat',
    startTimeUtc: new Date(Date.now() - 60_000).toISOString(),
    durationMinutes: 30,
    meetingType: 'Online',
    meetingLink: 'https://meet.example/1',
    mentorName: 'Sarah Miller'
  };

  const offlineUpcoming = {
    id: 2,
    topic: 'Coffee chat',
    startTimeUtc: new Date(Date.now() + 3_600_000).toISOString(),
    durationMinutes: 30,
    meetingType: 'Offline',
    meetingLink: null,
    mentorName: 'Ada Lovelace'
  };

  beforeEach(async () => {
    menteeApi = jasmine.createSpyObj<MenteeApiService>('MenteeApiService', [
      'getSessionsUpcoming'
    ]);
    authService = jasmine.createSpyObj<AuthService>('AuthService', ['handleUnauthorized']);
    menteeApi.getSessionsUpcoming.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [MenteeSessionsComponent],
      providers: [
        { provide: MenteeApiService, useValue: menteeApi },
        { provide: AuthService, useValue: authService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MenteeSessionsComponent);
  });

  it('renders empty state', () => {
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'No upcoming sessions'
    );
  });

  it('enables Join only inside the online join window', () => {
    menteeApi.getSessionsUpcoming.and.returnValue(
      of([
        onlineNow,
        {
          ...onlineNow,
          id: 3,
          topic: 'Future call',
          startTimeUtc: new Date(Date.now() + 3_600_000).toISOString()
        },
        offlineUpcoming
      ])
    );

    fixture.detectChanges();
    const joins = fixture.nativeElement.querySelectorAll('a.join-btn');
    expect(joins.length).toBe(1);
    expect(joins[0].getAttribute('href')).toBe('https://meet.example/1');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('N/A');
  });

  it('refreshes nowMs on the join-window timer', fakeAsync(() => {
    fixture.detectChanges();
    const before = fixture.componentInstance.nowMs;
    tick(AppConstants.joinWindowRefreshIntervalMs);
    expect(fixture.componentInstance.nowMs).toBeGreaterThanOrEqual(before);
    discardPeriodicTasks();
  }));

  it('handles 401 by clearing the session', () => {
    menteeApi.getSessionsUpcoming.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 401 }))
    );

    fixture.detectChanges();
    expect(authService.handleUnauthorized).toHaveBeenCalled();
  });
});
