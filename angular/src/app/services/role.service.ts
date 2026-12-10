import { Injectable } from '@angular/core';
import { Role } from '../models/models';

export type ProtectedPage =
  | 'form'
  | 'dashboard'
  | 'history'
  | 'customer'
  | 'reset-password'
  | 'add-staff';

@Injectable({ providedIn: 'root' })
export class RoleService {
  canAccess(role: Role | null, page: ProtectedPage): boolean {
    if (role === 'ADMIN') {
      return true;
    }
    switch (page) {
      case 'dashboard':
        return role === 'SALE' || role === 'STAFF' || role === 'DELIVERY';
      case 'form':
      case 'history':
        return role === 'SALE';
      case 'customer':
      case 'reset-password':
      case 'add-staff':
        return false;
    }
  }
}
