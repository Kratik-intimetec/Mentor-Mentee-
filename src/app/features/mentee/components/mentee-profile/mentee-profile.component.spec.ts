import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { MenteeApiService } from '../../services/mentee-api.service';
import { MenteeProfileComponent } from './mentee-profile.component';

describe('MenteeProfileComponent', () => {
  let fixture: ComponentFixture<MenteeProfileComponent>;
  let component: MenteeProfileComponent;
  let menteeApi: jasmine.SpyObj<MenteeApiService>;
  let authService: jasmine.SpyObj<AuthService>;

  beforeEach(async () => {
    menteeApi = jasmine.createSpyObj<MenteeApiService>('MenteeApiService', [
      'getProfile',
      'updateSkills'
    ]);
    authService = jasmine.createSpyObj<AuthService>('AuthService', [
      'getSkills',
      'handleUnauthorized'
    ]);

    menteeApi.getProfile.and.returnValue(
      of({
        userId: 1,
        name: 'Yash Mentee',
        email: 'yash@example.com',
        contactNumber: '9876543210',
        skills: [{ id: 1, name: 'Python' }]
      })
    );
    authService.getSkills.and.returnValue(
      of([
        { id: 1, name: 'Python' },
        { id: 2, name: 'Java' },
        { id: 3, name: 'PHP' }
      ])
    );

    await TestBed.configureTestingModule({
      imports: [MenteeProfileComponent],
      providers: [
        { provide: MenteeApiService, useValue: menteeApi },
        { provide: AuthService, useValue: authService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MenteeProfileComponent);
    component = fixture.componentInstance;
  });

  it('loads profile details without edit mode', () => {
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Yash Mentee');
    expect(text).toContain('yash@example.com');
    expect(text).toContain('9876543210');
    expect(text).toContain('Python');
    expect(text).not.toContain('Role');
    expect(component.editing).toBeFalse();
  });

  it('shows Not provided when contact number is missing', () => {
    menteeApi.getProfile.and.returnValue(
      of({
        userId: 1,
        name: 'Yash Mentee',
        email: 'yash@example.com',
        contactNumber: null,
        skills: [{ id: 1, name: 'Python' }]
      })
    );
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Not provided');
  });

  it('validates empty skills before save', () => {
    fixture.detectChanges();
    component.startEdit();
    component.draftSkillIds = [];
    component.save();
    expect(component.saveError).toContain('at least one');
    expect(menteeApi.updateSkills).not.toHaveBeenCalled();
  });

  it('saves skills and shows success', () => {
    menteeApi.updateSkills.and.returnValue(
      of({
        userId: 1,
        name: 'Yash Mentee',
        email: 'yash@example.com',
        contactNumber: '9876543210',
        skills: [
          { id: 1, name: 'Python' },
          { id: 2, name: 'Java' }
        ]
      })
    );

    fixture.detectChanges();
    component.startEdit();
    component.draftSkillIds = [1, 2];
    component.save();

    expect(menteeApi.updateSkills).toHaveBeenCalledWith({ skillIds: [1, 2] });
    expect(component.editing).toBeFalse();
    expect(component.successMessage).toContain('updated');
  });

  it('cancels edits and restores previous selection', () => {
    fixture.detectChanges();
    component.startEdit();
    component.draftSkillIds = [2];
    component.cancelEdit();
    expect(component.editing).toBeFalse();
    expect(component.draftSkillIds).toEqual([1]);
  });

  it('handles unauthorized on profile load', () => {
    menteeApi.getProfile.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 403 }))
    );
    fixture.detectChanges();
    expect(authService.handleUnauthorized).toHaveBeenCalled();
  });
});
