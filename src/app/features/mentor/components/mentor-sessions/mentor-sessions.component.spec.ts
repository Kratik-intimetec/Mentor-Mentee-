import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { MentorUiConstants } from '../../../../shared/constants/mentor-ui.constants';
import { MentorApiService } from '../../services/mentor-api.service';
import { ScheduleMeetingFormComponent } from '../schedule-meeting-form/schedule-meeting-form.component';
import { MentorSessionsComponent } from './mentor-sessions.component';

describe('MentorSessionsComponent', () => {
  let fixture: ComponentFixture<MentorSessionsComponent>;
  let mentorApi: jasmine.SpyObj<MentorApiService>;
  let authService: jasmine.SpyObj<AuthService>;

  beforeEach(async () => {
    mentorApi = jasmine.createSpyObj<MentorApiService>('MentorApiService', [
      'getMentees',
      'getUpcomingMentorSessions',
      'createSession',
      'getMentorSession',
      'rescheduleSession'
    ]);
    authService = jasmine.createSpyObj<AuthService>('AuthService', ['handleUnauthorized']);
    mentorApi.getMentees.and.returnValue(of([]));
    mentorApi.getUpcomingMentorSessions.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [MentorSessionsComponent],
      providers: [
        provideRouter([]),
        { provide: MentorApiService, useValue: mentorApi },
        { provide: AuthService, useValue: authService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MentorSessionsComponent);
  });

  it('shows upcoming sessions list with schedule CTA and empty state', () => {
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Upcoming Sessions');
    expect(text).toContain('+ Schedule Session');
    expect(text).toContain('No upcoming sessions');
    expect(text).toContain('Sessions you schedule will appear here.');
    expect(text).not.toContain('Schedule Meetings');
    expect(fixture.nativeElement.querySelector('.breadcrumb')).toBeNull();
  });

  it('opens schedule form when CTA is clicked', fakeAsync(() => {
    mentorApi.getMentees.and.returnValue(
      of([{ menteeUserId: 20, name: 'Yash Gupta', email: 'yash@example.com', skills: ['Python'] }])
    );
    fixture.detectChanges();

    fixture.componentInstance.openSchedule();
    fixture.detectChanges();
    tick();
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Schedule Meetings');
    expect(text).toContain('Yash Gupta');
    expect(text).toContain('yash@example.com');
    expect(fixture.componentInstance.mentees).toEqual([
      { menteeUserId: 20, name: 'Yash Gupta', email: 'yash@example.com' }
    ]);
  }));

  it('lists upcoming sessions with Reschedule action', () => {
    mentorApi.getUpcomingMentorSessions.and.returnValue(
      of([
        {
          id: 1,
          topic: 'Career chat',
          startTimeUtc: '2026-12-30T10:00:00Z',
          durationMinutes: 30,
          meetingType: 'Online',
          meetingLink: 'https://meet.example.com/a',
          participants: [{ menteeUserId: 20, name: 'Yash Gupta', email: 'yash@example.com' }]
        }
      ])
    );
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Upcoming Sessions');
    expect(text).toContain('Career chat');
    expect(text).toContain('Yash Gupta');
    expect(text).toContain('Reschedule');
  });

  it('opens reschedule form prefilled from session API', fakeAsync(() => {
    mentorApi.getMentees.and.returnValue(
      of([{ menteeUserId: 20, name: 'Yash Gupta', email: 'yash@example.com', skills: [] }])
    );
    mentorApi.getMentorSession.and.returnValue(
      of({
        id: 9,
        topic: 'Kickoff',
        startTimeUtc: '2026-12-30T10:00:00.000Z',
        durationMinutes: 45,
        meetingType: 'Online',
        meetingLink: 'https://meet.example.com/a',
        participants: [{ menteeUserId: 20, name: 'Yash Gupta', email: 'yash@example.com' }]
      })
    );
    fixture.detectChanges();

    fixture.componentInstance.openReschedule(9);
    fixture.detectChanges();
    tick();
    fixture.detectChanges();

    expect(fixture.componentInstance.isRescheduleMode).toBeTrue();
    expect(mentorApi.getMentorSession).toHaveBeenCalledWith(9);

    const form = fixture.debugElement.query(
      (el) => el.componentInstance instanceof ScheduleMeetingFormComponent
    ).componentInstance as ScheduleMeetingFormComponent;

    expect(form.form.controls.meetingTopic.value).toBe('Kickoff');
    expect(form.form.controls.durationMinutes.value).toBe(45);
    expect(form.form.controls.selectedMenteeIds.value).toEqual([20]);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Reschedule Meeting');
  }));

  it('keeps form values on 409 conflict and shows API message', fakeAsync(() => {
    mentorApi.getMentees.and.returnValue(
      of([{ menteeUserId: 20, name: 'Yash Gupta', email: 'yash@example.com', skills: [] }])
    );
    mentorApi.createSession.and.returnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: {
              message: 'You have another session in this time slot. Please select a different time.'
            }
          })
      )
    );
    fixture.detectChanges();
    fixture.componentInstance.openSchedule();
    fixture.detectChanges();
    tick();
    fixture.detectChanges();

    const form = fixture.debugElement.query(
      (el) => el.componentInstance instanceof ScheduleMeetingFormComponent
    ).componentInstance as ScheduleMeetingFormComponent;

    form.form.controls.meetingTopic.setValue('Conflict topic');
    form.form.controls.dateTime.setValue('2099-12-30T10:00');
    form.form.controls.durationMinutes.setValue(30);
    form.toggleMentee(20);

    fixture.componentInstance.onScheduleMeeting({
      meetingTopic: 'Conflict topic',
      dateTime: '2099-12-30T10:00',
      durationMinutes: 30,
      meetingType: 'Offline',
      meetingLink: '',
      menteeUserIds: [20]
    });
    fixture.detectChanges();

    expect(fixture.componentInstance.view).toBe('schedule');
    expect(fixture.componentInstance.scheduleError).toContain('another session in this time slot');
    expect(form.form.controls.meetingTopic.value).toBe('Conflict topic');
    expect(form.form.controls.dateTime.value).toBe('2099-12-30T10:00');
    expect(form.form.controls.selectedMenteeIds.value).toEqual([20]);
    expect(mentorApi.getUpcomingMentorSessions).toHaveBeenCalledTimes(1);
  }));

  it('blocks schedule submit for empty topic, past datetime, and Online without https', () => {
    fixture.detectChanges();

    fixture.componentInstance.onScheduleMeeting({
      meetingTopic: '   ',
      dateTime: '2099-01-01T10:00',
      durationMinutes: 30,
      meetingType: 'Offline',
      meetingLink: '',
      menteeUserIds: [20]
    });
    expect(fixture.componentInstance.scheduleError).toBe(MentorUiConstants.scheduleTopicRequired);

    fixture.componentInstance.onScheduleMeeting({
      meetingTopic: 'Kickoff',
      dateTime: '2020-01-01T10:00',
      durationMinutes: 30,
      meetingType: 'Offline',
      meetingLink: '',
      menteeUserIds: [20]
    });
    expect(fixture.componentInstance.scheduleError).toBe(MentorUiConstants.scheduleStartMustBeFuture);

    fixture.componentInstance.onScheduleMeeting({
      meetingTopic: 'Kickoff',
      dateTime: '2099-01-01T10:00',
      durationMinutes: 30,
      meetingType: 'Online',
      meetingLink: 'http://bad.example',
      menteeUserIds: [20]
    });
    expect(fixture.componentInstance.scheduleError).toBe(MentorUiConstants.scheduleOnlineLinkRequired);
    expect(mentorApi.createSession).not.toHaveBeenCalled();
  });

  it('returns to list and refreshes sessions on create success', fakeAsync(() => {
    mentorApi.getMentees.and.returnValue(
      of([{ menteeUserId: 20, name: 'Yash Gupta', email: 'yash@example.com', skills: [] }])
    );
    mentorApi.createSession.and.returnValue(
      of({
        id: 9,
        topic: 'Kickoff',
        startTimeUtc: '2026-12-30T10:00:00Z',
        durationMinutes: 30,
        meetingType: 'Offline',
        meetingLink: null,
        participants: [{ menteeUserId: 20, name: 'Yash Gupta', email: 'yash@example.com' }]
      })
    );
    fixture.detectChanges();
    fixture.componentInstance.openSchedule();
    fixture.detectChanges();
    tick();
    fixture.detectChanges();

    fixture.componentInstance.onScheduleMeeting({
      meetingTopic: 'Kickoff',
      dateTime: '2099-12-30T10:00',
      durationMinutes: 30,
      meetingType: 'Offline',
      meetingLink: '',
      menteeUserIds: [20]
    });
    fixture.detectChanges();

    expect(fixture.componentInstance.view).toBe('list');
    expect(fixture.componentInstance.scheduleSuccess).toContain('scheduled successfully');
    expect(mentorApi.getUpcomingMentorSessions).toHaveBeenCalledTimes(2);
  }));

  it('calls rescheduleSession API when saving in reschedule mode', fakeAsync(() => {
    mentorApi.getMentees.and.returnValue(
      of([{ menteeUserId: 20, name: 'Yash Gupta', email: 'yash@example.com', skills: [] }])
    );
    mentorApi.getMentorSession.and.returnValue(
      of({
        id: 9,
        topic: 'Kickoff',
        startTimeUtc: '2026-12-30T10:00:00.000Z',
        durationMinutes: 30,
        meetingType: 'Offline',
        meetingLink: null,
        participants: [{ menteeUserId: 20, name: 'Yash Gupta', email: 'yash@example.com' }]
      })
    );
    mentorApi.rescheduleSession.and.returnValue(
      of({
        id: 9,
        topic: 'Kickoff updated',
        startTimeUtc: '2026-12-31T11:00:00Z',
        durationMinutes: 45,
        meetingType: 'Offline',
        meetingLink: null,
        participants: [{ menteeUserId: 20, name: 'Yash Gupta', email: 'yash@example.com' }]
      })
    );
    fixture.detectChanges();
    fixture.componentInstance.openReschedule(9);
    fixture.detectChanges();
    tick();
    fixture.detectChanges();

    fixture.componentInstance.onScheduleMeeting({
      meetingTopic: 'Kickoff updated',
      dateTime: '2099-12-31T11:00',
      durationMinutes: 45,
      meetingType: 'Offline',
      meetingLink: '',
      menteeUserIds: [20]
    });
    fixture.detectChanges();

    expect(mentorApi.rescheduleSession).toHaveBeenCalled();
    expect(mentorApi.createSession).not.toHaveBeenCalled();
    expect(fixture.componentInstance.view).toBe('list');
    expect(fixture.componentInstance.scheduleSuccess).toContain('rescheduled successfully');
  }));
});

