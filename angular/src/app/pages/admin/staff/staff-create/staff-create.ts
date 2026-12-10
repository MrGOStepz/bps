import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { StaffService } from '../../../../services/staff.service';

@Component({
  selector: 'app-staff-create',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './staff-create.html'
})
export class StaffCreatePage {
  private readonly fb = inject(FormBuilder);
  private readonly staffService = inject(StaffService);
  private readonly router = inject(Router);

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(255)]],
    username: ['', [Validators.required, Validators.maxLength(255)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(255)]],
    phoneNumber: ['', [Validators.maxLength(50)]],
    role: ['STAFF' as 'ADMIN' | 'SALE' | 'STAFF' | 'DELIVERY', Validators.required],
    status: ['active' as 'active' | 'inactive', Validators.required],
    password: ['', [Validators.required, Validators.minLength(4)]]
  });

  create(): void {
    if (this.form.invalid || this.loading()) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    this.staffService.create(this.form.getRawValue()).subscribe({
      next: () => {
        this.loading.set(false);
        void this.router.navigate(['/admin/staff']);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        const message = error instanceof HttpErrorResponse ? error.error?.message : null;
        this.error.set(typeof message === 'string' ? message : 'Unable to create staff account.');
      }
    });
  }
}
