import { Component, inject, signal, OnInit } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { CustomerService } from '../../services/customer.service';
import { Customer } from '../../models/models';
import { AuthService } from '../../services/auth.service';

function emptyCustomer(): Customer {
  return { customerId: null, name: '', phone: '', address: '', location: '' };
}

@Component({
  selector: 'app-customer',
  imports: [FormsModule],
  templateUrl: './customer.html'
})
export class CustomerPage implements OnInit {
  private customerService = inject(CustomerService);
  protected auth = inject(AuthService);

  customers = signal<Customer[]>([]);
  search = signal('');
  editing = signal<Customer | null>(null);
  isNew = signal(false);
  loading = signal(false);
  error = signal<string | null>(null);
  notice = signal<string | null>(null);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.customerService.list(this.search() || undefined).subscribe({
      next: (list) => {
        this.customers.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.error.set('Unable to load customers. Please try again.');
      }
    });
  }

  startCreate(): void {
    this.editing.set(emptyCustomer());
    this.isNew.set(true);
  }

  startEdit(customer: Customer): void {
    this.editing.set({ ...customer });
    this.isNew.set(false);
  }

  cancel(): void {
    this.editing.set(null);
  }

  updateField(field: keyof Customer, value: string): void {
    const current = this.editing();
    if (current) {
      this.editing.set({ ...current, [field]: value });
    }
  }

  save(): void {
    const customer = this.editing();
    if (!customer || this.loading()) {
      return;
    }
    if (!customer.name.trim()) {
      this.error.set('Customer name is required.');
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    const request = this.isNew()
      ? this.customerService.create(customer)
      : this.customerService.update(customer.customerId!, customer);
    request.subscribe({
      next: () => {
        this.editing.set(null);
        this.notice.set(this.isNew() ? 'Customer created.' : 'Customer updated.');
        this.load();
      },
      error: (error: unknown) => {
        this.loading.set(false);
        const message = error instanceof HttpErrorResponse ? error.error?.message : null;
        this.error.set(typeof message === 'string' ? message : 'Unable to save customer. Please try again.');
      }
    });
  }

  remove(customer: Customer): void {
    if (customer.customerId == null || this.auth.role() !== 'ADMIN'
        || !window.confirm(`Delete customer ${customer.name}?`)) {
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    this.customerService.delete(customer.customerId).subscribe({
      next: () => {
        this.notice.set('Customer deleted.');
        this.load();
      },
      error: () => {
        this.loading.set(false);
        this.error.set('Unable to delete customer. Please try again.');
      }
    });
  }
}
