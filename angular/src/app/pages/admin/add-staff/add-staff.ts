import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Role } from '../../../models/models';
import { CreateStaffRequest, UserService } from '../../../services/user.service';

@Component({
  selector: 'app-add-staff',
  imports: [FormsModule, RouterLink],
  templateUrl: './add-staff.html'
})
export class AddStaffPage {
  private userService = inject(UserService);
  private router = inject(Router);

  readonly name = signal('');
  readonly username = signal('');
  readonly password = signal('');
  readonly role = signal<Role>('STAFF');
  readonly email = signal('');
  readonly phoneNumber = signal('');
  readonly status = signal<'active' | 'inactive'>('active');
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  create(): void {
    if (this.loading()) {
      return;
    }
    this.error.set(null);
    this.loading.set(true);

    const request: CreateStaffRequest = {
      name: this.name().trim(),
      username: this.username().trim(),
      password: this.password(),
      role: this.role(),
      email: this.email().trim(),
      phoneNumber: this.phoneNumber().trim(),
      status: this.status()
    };

    this.userService.createStaff(request).subscribe({
      next: () => {
        this.loading.set(false);
        void this.router.navigate(['/admin/reset-password']);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(error instanceof HttpErrorResponse && typeof error.error === 'string'
          ? error.error
          : 'Unable to create staff account. Please try again.');
      }
    });
  }
}
