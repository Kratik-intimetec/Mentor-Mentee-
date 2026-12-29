import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FillFeedbackDialogComponent } from './fill-feedback-dialog.component';

describe('FillFeedbackDialogComponent', () => {
  let fixture: ComponentFixture<FillFeedbackDialogComponent>;
  let component: FillFeedbackDialogComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FillFeedbackDialogComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(FillFeedbackDialogComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('open', true);
    fixture.componentRef.setInput('otherPersonName', 'Ada Lovelace');
    fixture.componentRef.setInput('sessionId', 42);
    fixture.detectChanges();
  });

  it('shows name and meeting id', () => {
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Ada Lovelace');
    expect(text).toContain('Meeting ID: 42');
  });

  it('blocks submit when rating and comment are missing', () => {
    const submitted = jasmine.createSpy('submitted');
    component.submitted.subscribe(submitted);

    component.onSubmit();
    fixture.detectChanges();

    expect(submitted).not.toHaveBeenCalled();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'Select a rating from 1 to 5.'
    );
  });

  it('emits payload when valid', () => {
    const submitted = jasmine.createSpy('submitted');
    component.submitted.subscribe(submitted);

    component.selectRating(4);
    component.form.controls.comment.setValue('Great session');
    component.onSubmit();

    expect(submitted).toHaveBeenCalledWith({ rating: 4, comment: 'Great session' });
  });

  it('blocks whitespace-only comment', () => {
    const submitted = jasmine.createSpy('submitted');
    component.submitted.subscribe(submitted);

    component.selectRating(4);
    component.form.controls.comment.setValue('   ');
    component.onSubmit();
    fixture.detectChanges();

    expect(submitted).not.toHaveBeenCalled();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Comment is required.');
  });

  it('keeps values when open stays true after error', () => {
    component.selectRating(5);
    component.form.controls.comment.setValue('Kept');
    fixture.componentRef.setInput('errorMessage', 'Server error');
    fixture.detectChanges();

    expect(component.form.controls.rating.value).toBe(5);
    expect(component.form.controls.comment.value).toBe('Kept');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Server error');
  });

  it('disables submit while saving', () => {
    fixture.componentRef.setInput('saving', true);
    fixture.detectChanges();
    const submitBtn = fixture.nativeElement.querySelector(
      'button.submit-btn'
    ) as HTMLButtonElement;
    expect(submitBtn.disabled).toBeTrue();
  });
});
