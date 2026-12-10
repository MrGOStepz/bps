import { HttpErrorResponse } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Staff } from '../../../../models/models';
import { StaffService } from '../../../../services/staff.service';

@Component({
  selector: 'app-staff-list',
  imports: [RouterLink, DatePipe],
  templateUrl: './staff-list.html'
})
export class StaffListPage implements OnInit {
  private readonly staffService = inject(StaffService);

  readonly staff = signal<Staff[]>([]);
  readonly search = signal('');
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);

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
