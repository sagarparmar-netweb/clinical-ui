import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { EnvironmentService } from '../services/environment.service';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = () => {
  const env = inject(EnvironmentService).environment();
  const router = inject(Router);

  if (!env) {
    return router.createUrlTree(['/']);
  }

  if (!env.requiresAuth) {
    return true;
  }

  return inject(AuthService).hasToken(env.key)
    ? true
    : router.createUrlTree(['/login']);
};