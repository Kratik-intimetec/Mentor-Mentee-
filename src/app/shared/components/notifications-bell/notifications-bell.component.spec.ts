import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { of } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationsApiService } from '../../../core/services/notifications-api.service';
import { NotificationsBellComponent } from './notifications-bell.component';

describe('NotificationsBellComponent', () => {
  let fixture: ComponentFixture<NotificationsBellComponent>;
  let notificationsApi: jasmine.SpyObj<NotificationsApiService>;

  beforeEach(async () => {
    notificationsApi = jasmine.createSpyObj<NotificationsApiService>('NotificationsApiService', [
      'getNotifications',
      'markAllRead'
    ]);
    notificationsApi.getNotifications.and.returnValue(
      of([
        {
          id: 1,
          message: 'Ada sent you a mentorship request.',
          isRead: false,
          createdAtUtc: new Date().toISOString()
        }
      ])
    );
    notificationsApi.markAllRead.and.returnValue(of(void 0));

    await TestBed.configureTestingModule({
      imports: [NotificationsBellComponent],
      providers: [
        { provide: NotificationsApiService, useValue: notificationsApi },
        { provide: AuthService, useValue: jasmine.createSpyObj('AuthService', ['handleUnauthorized']) }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(NotificationsBellComponent);
  });

  it('shows unread dot and marks read when opened', fakeAsync(() => {
    fixture.detectChanges();
    tick(0);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.notification-dot')).not.toBeNull();

    fixture.componentInstance.togglePanel();
    fixture.detectChanges();

    expect(notificationsApi.markAllRead).toHaveBeenCalled();
    expect(fixture.componentInstance.hasUnread).toBeFalse();
  }));
});
