import { HttpErrorResponse } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Staff } from '../../../../models/models';
import { StaffService } from '../../../../services/staff.service';
import { UserService } from '../../../../services/user.service';

@Component({
  selector: 'app-staff-list',
  imports: [RouterLink, DatePipe, FormsModule],
  templateUrl: './staff-list.html'
})
export class StaffListPage implements OnInit {
  private readonly staffService = inject(StaffService);
  private readonly userService = inject(UserService);

  readonly staff = signal<Staff[]>([]);
  readonly search = signal('');
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  readonly selectedStaff = signal<Staff | null>(null);
  readonly newPassword = signal('');
  readonly confirmPassword = signal('');
  readonly modalError = signal<string | null>(null);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.staffService.list(this.search().trim()).subscribe({
      next: (staff) => {
        this.staff.set(staff);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.error.set('Unable to load staff accounts.');
      }
    });
  }

  updateSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
  }

  openResetPassword(user: Staff): void {
    this.selectedStaff.set(user);
    this.newPassword.set('');
    this.confirmPassword.set('');
    this.modalError.set(null);
  }

  closeResetPassword(): void {
    if (!this.loading()) {
      this.selectedStaff.set(null);
      this.modalError.set(null);
    }
  }

  resetPassword(): void {
    const user = this.selectedStaff();
    const password = this.newPassword();
    if (!user || this.loading()) {
      return;
    }
    if (password.length < 4) {
      this.modalError.set('Password must be at least 4 characters.');
      return;
    }
    if (password !== this.confirmPassword()) {
      this.modalError.set('Passwords do not match.');
      return;
    }

    this.loading.set(true);
    this.modalError.set(null);
    this.userService.resetPassword(user.staffId, password).subscribe({
      next: (result) => {
        this.loading.set(false);
        this.selectedStaff.set(null);
        this.notice.set(result.message);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        const message = error instanceof HttpErrorResponse
          ? typeof error.error === 'string'
            ? error.error
            : error.error?.message
          : null;
        this.modalError.set(message || 'Password reset failed. Please try again.');
      }
    });
  }

  toggleStatus(user: Staff): void {
    const status = user.status === 'active' ? 'inactive' : 'active';
    const action = status === 'active' ? 'activate' : 'deactivate';
    if (!window.confirm(`Are you sure you want to ${action} ${user.username}?`)) {
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    this.notice.set(null);
    this.staffService.updateStatus(user.staffId, status).subscribe({
      next: (updated) => {
        this.staff.update((list) => list.map((item) => item.staffId === updated.staffId ? updated : item));
        this.notice.set(`${updated.username} is now ${updated.status}.`);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        const message = error instanceof HttpErrorResponse ? error.error?.message : null;
        this.error.set(typeof message === 'string' ? message : 'Unable to update staff status.');
      }
    });
  }
}
