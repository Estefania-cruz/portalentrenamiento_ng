import { HttpInterceptorFn, HttpErrorResponse, HttpClient, HttpEvent, HttpRequest, HttpHandlerFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError, BehaviorSubject, filter, take, switchMap, Observable } from 'rxjs';

let isRefreshing = false;
const refreshTokenSubject: BehaviorSubject<string | null> = new BehaviorSubject<string | null>(null);

// Host base del backend para peticiones de refresco
const BASE_URL = 'http://10.30.199.141:8080/efectivaleria-entrenador/api';

export const authInterceptor: HttpInterceptorFn = (req: HttpRequest<unknown>, next: HttpHandlerFn): Observable<HttpEvent<unknown>> => {
  const router = inject(Router);
  const http = inject(HttpClient);
  
  // Soporta tanto 'accessToken' como 'token'
  const accessToken = localStorage.getItem('accessToken') || localStorage.getItem('token');

  const isPublic = req.url.includes('/api/login/') || req.url.includes('/api/ejecutivo/');

  let authReq = req;
  if (!isPublic && accessToken) {
    authReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${accessToken}`
      }
    });
  }

  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      const authError = error.headers.get('X-Auth-Error');

      if (error.status === 401 && !isPublic) {
        // Si el backend envía el header X-Auth-Error o simplemente responde 401 en endpoints privados
        if (authError === 'TOKEN_EXPIRADO' || !authError) {
          return handleRefreshToken(authReq, next, http, router);
        } else {
          logoutAndRedirect(router);
        }
      }

      return throwError(() => error);
    })
  );
};

function handleRefreshToken(
  req: HttpRequest<unknown>, 
  next: HttpHandlerFn, 
  http: HttpClient, 
  router: Router
): Observable<HttpEvent<unknown>> {
  const refreshToken = localStorage.getItem('refreshToken');

  if (!refreshToken) {
    logoutAndRedirect(router);
    return throwError(() => new Error('No se encontró Refresh Token disponible.'));
  }

  if (!isRefreshing) {
    isRefreshing = true;
    refreshTokenSubject.next(null);

    // URL corregida con la IP y puerto del backend
    return http.post<any>(`${BASE_URL}/login/refresh-token`, { refreshToken }).pipe(
      switchMap((res: any) => {
        isRefreshing = false;

        const newAccessToken = res?.data?.accessToken || res?.accessToken;
        const newRefreshToken = res?.data?.refreshToken || res?.refreshToken || refreshToken;

        if (res?.success !== false && newAccessToken) {
          localStorage.setItem('token', newAccessToken);
          localStorage.setItem('accessToken', newAccessToken);
          localStorage.setItem('refreshToken', newRefreshToken);

          refreshTokenSubject.next(newAccessToken);

          return next(
            req.clone({
              setHeaders: {
                Authorization: `Bearer ${newAccessToken}`
              }
            })
          );
        }

        logoutAndRedirect(router);
        return throwError(() => new Error('Error al intentar renovar la sesión.'));
      }),
      catchError((refreshErr) => {
        isRefreshing = false;
        logoutAndRedirect(router);
        return throwError(() => refreshErr);
      })
    );
  } else {
    return refreshTokenSubject.pipe(
      filter((token): token is string => token !== null),
      take(1),
      switchMap((newToken) => {
        return next(
          req.clone({
            setHeaders: {
              Authorization: `Bearer ${newToken}`
            }
          })
        );
      })
    );
  }
}

function logoutAndRedirect(router: Router): void {
  localStorage.clear();
  router.navigate(['/login-supervisor']);
}