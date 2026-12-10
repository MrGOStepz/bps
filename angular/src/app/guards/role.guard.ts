import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { ProtectedPage } from '../services/role.service';
import { AuthService } from '../services/auth.service';

export const roleGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const page = route.data['page'] as ProtectedPage | undefined;
  if (!auth.isLoggedIn()) {
    return router.createUrlTree(['/login']);
  }
  return page && auth.canAccess(page) ? true : router.createUrlTree(['/dashboard']);
};
