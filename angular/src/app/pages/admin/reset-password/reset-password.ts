import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { Staff } from '../../../models/models';
import { UserService } from '../../../services/user.service';

@Component({
  selector: 'app-reset-password',
  imports: [FormsModule],
  templateUrl: './reset-password.html'
})
export class ResetPasswordPage implements OnInit {
  private userService = inject(UserService);
  private route = inject(ActivatedRoute);
  private selectedFromRoute = false;

  readonly staff = signal<Staff[]>([]);
  readonly search = signal('');
  readonly newPassword = signal('');
  readonly confirmPassword = signal('');
  readonly selectedStaff = signal<Staff | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  readonly modalError = signal<string | null>(null);

  ngOnInit(): void {
    this.loadStaff();
  }

  loadStaff(): void {
    this.loading.set(true);
    this.error.set(null);
    this.userService.getStaff(this.search().trim()).subscribe({
      next: (staff) => {
        this.staff.set(staff);
        this.loading.set(false);
        const staffId = Number(this.route.snapshot.queryParamMap.get('staffId'));
        if (!this.selectedFromRoute && Number.isInteger(staffId) && staffId > 0) {
          const selected = staff.find((user) => user.staffId === staffId);
          if (selected) {
            this.selectedFromRoute = true;
            this.resetPassword(selected);
          }
        }
      },
      error: () => {
        this.loading.set(false);
        this.error.set('Unable to load staff. Please try again.');
      }
    });
  }

  resetPassword(user: Staff): void {
    this.selectedStaff.set(user);
    this.newPassword.set('');
    this.confirmPassword.set('');
    this.modalError.set(null);
  }

  closeResetDialog(): void {
    if (this.loading()) {
      return;
    }
    this.selectedStaff.set(null);
    this.modalError.set(null);
  }

  confirmReset(): void {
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

    this.modalError.set(null);
    this.notice.set(null);
    this.error.set(null);
    this.loading.set(true);
    this.userService.resetPassword(user.staffId, password).subscribe({
      next: (result) => {
        this.loading.set(false);
        this.newPassword.set('');
        this.confirmPassword.set('');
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
}
