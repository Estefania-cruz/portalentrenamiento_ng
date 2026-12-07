import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';

export const roleGuard: CanActivateFn = (route, state) => {
  const router = inject(Router);
  
  const rol = (localStorage.getItem('rol') || '').toLowerCase().replace(/"/g, '').trim(); 
  const idEjecutivo = localStorage.getItem('idEjecutivo');

  if (!rol && !idEjecutivo) {
    router.navigate(['/login']);
    return false;
  }

  const rolesPermitidos: string[] = route.data?.['roles'] || [];

  if (rolesPermitidos.length === 0 || rolesPermitidos.includes(rol)) {
    return true;
  }

  if (rol === 'ejecutivo') {
    router.navigate(['/entrenamiento']);
    return false;
  }

  router.navigate(['/login']);
  return false;
};