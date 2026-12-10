import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Role, Staff } from '../models/models';

export interface StaffWriteRequest {
  name: string;
  username: string;
  email: string;
  phoneNumber: string;
  role: Role;
  status: 'active' | 'inactive';
  password?: string;
}

@Injectable({ providedIn: 'root' })
export class StaffService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/staff';

  list(search = ''): Observable<Staff[]> {
    const params = search ? new HttpParams().set('search', search) : undefined;
    return this.http.get<Staff[]>(this.base, { params });
  }

  get(id: number): Observable<Staff> {
    return this.http.get<Staff>(`${this.base}/${id}`);
  }

  create(staff: StaffWriteRequest): Observable<Staff> {
    return this.http.post<Staff>(this.base, staff);
  }

  update(id: number, staff: StaffWriteRequest): Observable<Staff> {
    return this.http.put<Staff>(`${this.base}/${id}`, staff);
  }

  updateStatus(id: number, status: 'active' | 'inactive'): Observable<Staff> {
    return this.http.patch<Staff>(`${this.base}/${id}/status`, { status });
  }
}
