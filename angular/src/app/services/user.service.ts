import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ResetPasswordResponse, Role, Staff } from '../models/models';

export interface CreateStaffRequest {
  name: string;
  username: string;
  password: string;
  role: Role;
  email: string;
  phoneNumber: string;
  status: 'active' | 'inactive';
}

@Injectable({ providedIn: 'root' })
export class UserService {
  private http = inject(HttpClient);

  getStaff(search = ''): Observable<Staff[]> {
    const params = search ? new HttpParams().set('search', search) : undefined;
    return this.http.get<Staff[]>('/api/staff', { params });
  }

  createStaff(staff: CreateStaffRequest): Observable<Staff> {
    return this.http.post<Staff>('/api/staff', staff);
  }

  resetPassword(staffId: number, newPassword: string): Observable<ResetPasswordResponse> {
    return this.http.post<ResetPasswordResponse>('/api/staff/reset-password', {
      staffId,
      newPassword: newPassword || null
    });
  }
}
