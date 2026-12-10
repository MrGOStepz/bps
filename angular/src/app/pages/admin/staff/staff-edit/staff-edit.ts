import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Staff } from '../../../../models/models';
import { StaffService } from '../../../../services/staff.service';

@Component({
  selector: 'app-staff-edit',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './staff-edit.html'
})
export class StaffEditPage implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly staffService = inject(StaffService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly staff = signal<Staff | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(255)]],
    username: ['', [Validators.required, Validators.maxLength(255)]],
    email: ['', [Validators.email, Validators.maxLength(255)]],
    phoneNumber: ['', [Validators.maxLength(50)]],
    role: ['STAFF' as 'ADMIN' | 'SALE' | 'STAFF' | 'DELIVERY', Validators.required],
    status: ['active' as 'active' | 'inactive', Validators.required]
  });

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isInteger(id) || id < 1) {
      this.error.set('Invalid staff account.');
      return;
    }
    this.loading.set(true);
    this.staffService.get(id).subscribe({
      next: (staff) => {
        this.staff.set(staff);
        this.form.patchValue({
          name: staff.name ?? '',
          username: staff.username,
          email: staff.email ?? '',
          phoneNumber: staff.phoneNumber ?? '',
          role: staff.role,
          status: staff.status
        });
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.error.set('Unable to load this staff account.');
      }
    });
  }

  save(): void {
    const user = this.staff();
    if (!user || this.loading()) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Please correct the highlighted fields before saving.');
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    this.staffService.update(user.staffId, this.form.getRawValue()).subscribe({
      next: () => {
        this.loading.set(false);
        void this.router.navigate(['/admin/staff']);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(this.errorMessage(error));
      }
    });
  }

  private errorMessage(error: unknown): string {
    if (!(error instanceof HttpErrorResponse)) {
      return 'Unable to update staff account. Please try again.';
    }
    if (typeof error.error === 'string' && error.error.trim()) {
      return error.error;
    }
    const message = error.error?.message;
    if (typeof message === 'string' && message.trim()) {
      return message;
    }
    if (error.status === 401 || error.status === 403) {
      return 'Your session is not authorized to update staff. Sign in again as an administrator.';
    }
    if (error.status === 404) {
      return 'This staff account no longer exists. Return to the staff list and refresh.';
    }
    if (error.status === 0) {
      return 'The server could not be reached. Check your connection and try again.';
    }
    return 'Unable to update staff account. Please try again.';
  }
}
