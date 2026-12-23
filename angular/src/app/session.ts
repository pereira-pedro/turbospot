import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs';

export interface Identity {
  token: string;
  fullname: string;
  id: number;
}
interface ActiveSession extends Identity {
  expiresAt: number;
}

const storageKey = 'turbospot.session';

@Injectable({ providedIn: 'root' })
export class Session {
  private readonly router = inject(Router);
  private readonly active = signal<ActiveSession | null>(null);
  readonly current = this.active.asReadonly();
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    try {
      const session = JSON.parse(sessionStorage.getItem(storageKey) ?? 'null');
      if (typeof session?.token === 'string' && session.token && Number.isSafeInteger(session.id) &&
          session.expiresAt > Date.now() && session.expiresAt <= Date.now() + 3600000) {
        this.activate(session);
      } else {
        sessionStorage.removeItem(storageKey);
      }
    } catch {
      this.active.set(null);
    }
  }

  start({ id, token, fullname, expiresIn }: Identity & { expiresIn: number }) {
    const session = { id, token, fullname, expiresAt: Date.now() + expiresIn * 1000 };
    sessionStorage.setItem(storageKey, JSON.stringify(session));
    this.activate(session);
  }

  private activate(session: ActiveSession) {
    clearTimeout(this.timer);
    this.active.set(session);
    this.timer = setTimeout(() => this.logout(), session.expiresAt - Date.now());
  }

  logout() {
    clearTimeout(this.timer);
    this.active.set(null);
    sessionStorage.removeItem(storageKey);
    void this.router.navigateByUrl('/auth/login');
  }
}

export const authorize: HttpInterceptorFn = (req, next) => {
  const session = inject(Session);
  const identity = session.current();
  const signingIn = req.method === 'POST' && req.url === '/api/users/login';
  if (!identity || !req.url.startsWith('/api/') || signingIn) {
    return next(req);
  }
  const headers = { Authorization: 'Bearer ' + identity.token };
  return next(req.clone({ setHeaders: headers })).pipe(tap({
    error: (error: HttpErrorResponse) => {
      if ((error.status === 401 || error.status === 403) && identity === session.current()) {
        session.logout();
      }
    }
  }));
};
