import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, Input, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { interval, startWith, switchMap, take } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import {
  AppNotification,
  NotificationsApiService
} from '../../../core/services/notifications-api.service';
import { AppConstants } from '../../constants/app.constants';

@Component({
  selector: 'app-notifications-bell',
  standalone: true,
  templateUrl: './notifications-bell.component.html',
  styleUrl: './notifications-bell.component.css'
})
export class NotificationsBellComponent implements OnInit {
  private readonly notificationsApi = inject(NotificationsApiService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  @Input() ariaLabel = 'Notifications';
  @Input() emptyLabel = 'No notifications yet.';

  notifications: AppNotification[] = [];
  panelOpen = false;
  loading = false;
  loadError = '';

  get hasUnread(): boolean {
    return this.notifications.some((n) => !n.isRead);
  }

  ngOnInit(): void {
    interval(AppConstants.notificationsPollIntervalMs)
      .pipe(
        startWith(0),
        switchMap(() => this.notificationsApi.getNotifications()),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (items) => {
          this.notifications = items;
          this.loadError = '';
        },
        error: (error: HttpErrorResponse) => {
          if (error.status === 401 || error.status === 403) {
            this.authService.handleUnauthorized();
            return;
          }
          this.loadError = 'Could not load notifications.';
        }
      });
  }

  togglePanel(): void {
    this.panelOpen = !this.panelOpen;
    if (this.panelOpen) {
      this.markReadIfNeeded();
    }
  }

  closePanel(): void {
    this.panelOpen = false;
  }

  private markReadIfNeeded(): void {
    if (!this.hasUnread) {
      return;
    }

    this.notificationsApi
      .markAllRead()
      .pipe(take(1))
      .subscribe({
        next: () => {
          this.notifications = this.notifications.map((n) => ({ ...n, isRead: true }));
        },
        error: (error: HttpErrorResponse) => {
          if (error.status === 401 || error.status === 403) {
            this.authService.handleUnauthorized();
          }
        }
      });
  }
}
