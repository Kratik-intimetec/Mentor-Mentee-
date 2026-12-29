import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ScheduleMeetingFormComponent } from './schedule-meeting-form.component';

describe('ScheduleMeetingFormComponent', () => {
  let fixture: ComponentFixture<ScheduleMeetingFormComponent>;
  let component: ScheduleMeetingFormComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ScheduleMeetingFormComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(ScheduleMeetingFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  function futureDateTimeLocal(): string {
    const date = new Date(Date.now() + 60 * 60 * 1000);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  it('shows empty mentee state by default', () => {
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('No mentees to display');
  });

  it('does not show Venue field; shows Meeting Link only for Online', () => {
    expect(component.isOffline).toBeTrue();
    expect(fixture.nativeElement.querySelector('input[formcontrolname="venue"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('input[formcontrolname="meetingLink"]')).toBeNull();

    component.selectMeetingType('Online');
    fixture.detectChanges();

    expect(component.isOffline).toBeFalse();
    expect(fixture.nativeElement.querySelector('input[formcontrolname="venue"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('input[formcontrolname="meetingLink"]')).toBeTruthy();
  });

  it('emits scheduleMeeting draft without venue', () => {
    const emitted: unknown[] = [];
    component.scheduleMeeting.subscribe((draft) => emitted.push(draft));

    fixture.componentRef.setInput('mentees', [
      { menteeUserId: 10, name: 'Ada Lovelace', email: 'ada@example.com' },
      { menteeUserId: 11, name: 'Grace Hopper', email: 'grace@example.com' }
    ]);
    fixture.detectChanges();

    component.form.controls.meetingTopic.setValue('Kickoff');
    component.form.controls.dateTime.setValue(futureDateTimeLocal());
    component.form.controls.durationMinutes.setValue(45);
    component.toggleMentee(10);
    component.toggleMentee(11);
    component.onScheduleMeeting();

    expect(emitted.length).toBe(1);
    expect(emitted[0]).toEqual(
      jasmine.objectContaining({
        meetingTopic: 'Kickoff',
        durationMinutes: 45,
        meetingType: 'Offline',
        meetingLink: '',
        menteeUserIds: [10, 11]
      })
    );
    expect((emitted[0] as Record<string, unknown>)['venue']).toBeUndefined();
  });

  it('blocks empty topic', () => {
    const emitted: unknown[] = [];
    component.scheduleMeeting.subscribe((draft) => emitted.push(draft));
    component.form.controls.dateTime.setValue(futureDateTimeLocal());
    component.toggleMentee(1);
    component.onScheduleMeeting();
    expect(emitted.length).toBe(0);
    expect(component.fieldError).toContain('topic');
  });

  it('blocks past datetime', () => {
    const emitted: unknown[] = [];
    component.scheduleMeeting.subscribe((draft) => emitted.push(draft));
    component.form.controls.meetingTopic.setValue('Kickoff');
    component.form.controls.dateTime.setValue('2020-01-01T10:00');
    component.toggleMentee(1);
    component.onScheduleMeeting();
    expect(emitted.length).toBe(0);
    expect(component.fieldError).toContain('future');
  });

  it('blocks Online without https link', () => {
    const emitted: unknown[] = [];
    component.scheduleMeeting.subscribe((draft) => emitted.push(draft));
    component.selectMeetingType('Online');
    component.form.controls.meetingTopic.setValue('Kickoff');
    component.form.controls.dateTime.setValue(futureDateTimeLocal());
    component.form.controls.meetingLink.setValue('http://insecure.example');
    component.toggleMentee(1);
    component.onScheduleMeeting();
    expect(emitted.length).toBe(0);
    expect(component.fieldError.toLowerCase()).toContain('https');
  });

  it('resetForm clears values and restores duration default', () => {
    component.form.controls.meetingTopic.setValue('Kickoff');
    component.form.controls.dateTime.setValue(futureDateTimeLocal());
    component.form.controls.durationMinutes.setValue(60);
    component.selectMeetingType('Online');
    component.form.controls.meetingLink.setValue('https://meet.example.com/x');
    component.toggleMentee(7);

    component.resetForm();

    expect(component.form.controls.meetingTopic.value).toBe('');
    expect(component.form.controls.dateTime.value).toBe('');
    expect(component.form.controls.durationMinutes.value).toBe(30);
    expect(component.form.controls.meetingType.value).toBe('Offline');
    expect(component.form.controls.meetingLink.value).toBe('');
    expect(component.form.controls.selectedMenteeIds.value).toEqual([]);
  });

  it('populateFromSession prefills reschedule fields', () => {
    component.populateFromSession({
      id: 9,
      topic: 'Kickoff',
      startTimeUtc: '2026-12-30T10:00:00.000Z',
      durationMinutes: 45,
      meetingType: 'Online',
      meetingLink: 'https://meet.example.com/a',
      participants: [{ menteeUserId: 20, name: 'Yash Gupta', email: 'yash@example.com' }]
    });

    expect(component.form.controls.meetingId.value).toBe('9');
    expect(component.form.controls.meetingTopic.value).toBe('Kickoff');
    expect(component.form.controls.durationMinutes.value).toBe(45);
    expect(component.form.controls.meetingType.value).toBe('Online');
    expect(component.form.controls.meetingLink.value).toBe('https://meet.example.com/a');
    expect(component.form.controls.selectedMenteeIds.value).toEqual([20]);
    expect(component.form.controls.dateTime.value).toContain('T');
  });
});
