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

  it('shows empty mentee state by default', () => {
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('No mentees to display');
  });

  it('renders mentees from props', () => {
    fixture.componentRef.setInput('mentees', [
      { menteeUserId: 1, name: 'Ada Lovelace', email: 'ada@example.com' }
    ]);
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Ada Lovelace');
    expect(text).toContain('ada@example.com');
    expect(text).not.toContain('No mentees to display');
  });

  it('shows Venue for Offline and Meeting Link for Online', () => {
    expect(component.isOffline).toBeTrue();
    expect(fixture.nativeElement.querySelector('input[formcontrolname="venue"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('input[formcontrolname="meetingLink"]')).toBeNull();

    component.selectMeetingType('Online');
    fixture.detectChanges();

    expect(component.isOffline).toBeFalse();
    expect(fixture.nativeElement.querySelector('input[formcontrolname="venue"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('input[formcontrolname="meetingLink"]')).toBeTruthy();
  });

  it('emits scheduleMeeting draft with menteeUserIds and durationMinutes', () => {
    const emitted: unknown[] = [];
    component.scheduleMeeting.subscribe((draft) => emitted.push(draft));

    fixture.componentRef.setInput('mentees', [
      { menteeUserId: 10, name: 'Ada Lovelace', email: 'ada@example.com' },
      { menteeUserId: 11, name: 'Grace Hopper', email: 'grace@example.com' }
    ]);
    fixture.detectChanges();

    component.form.controls.meetingTopic.setValue('Kickoff');
    component.form.controls.dateTime.setValue('2026-12-30T10:00');
    component.form.controls.durationMinutes.setValue(45);
    component.form.controls.venue.setValue('Lab 1');
    component.toggleMentee(10);
    component.toggleMentee(11);
    component.onScheduleMeeting();

    expect(emitted.length).toBe(1);
    expect(emitted[0]).toEqual(
      jasmine.objectContaining({
        meetingTopic: 'Kickoff',
        dateTime: '2026-12-30T10:00',
        durationMinutes: 45,
        meetingType: 'Offline',
        meetingLink: '',
        menteeUserIds: [10, 11]
      })
    );
  });

  it('defaults durationMinutes to 30 and keeps form values after reset is not called', () => {
    component.form.controls.meetingTopic.setValue('Keep me');
    component.form.controls.dateTime.setValue('2026-12-30T10:00');
    component.form.controls.durationMinutes.setValue(30);
    component.toggleMentee(5);

    expect(component.form.controls.meetingTopic.value).toBe('Keep me');
    expect(component.form.controls.selectedMenteeIds.value).toEqual([5]);
    expect(component.form.controls.durationMinutes.value).toBe(30);
  });

  it('resetForm clears values and restores duration default', () => {
    component.form.controls.meetingTopic.setValue('Kickoff');
    component.form.controls.dateTime.setValue('2026-12-30T10:00');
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

  it('shows submitError from parent without clearing form', () => {
    component.form.controls.meetingTopic.setValue('Conflict topic');
    component.form.controls.dateTime.setValue('2026-12-30T10:00');
    fixture.componentRef.setInput(
      'submitError',
      'You have another session in this time slot. Please select a different time.'
    );
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('You have another session in this time slot');
    expect(component.form.controls.meetingTopic.value).toBe('Conflict topic');
    expect(component.form.controls.dateTime.value).toBe('2026-12-30T10:00');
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
