import { Injectable, signal, computed, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { LoginResponse, Role } from '../models/models';
import { RoleService } from './role.service';

const STORAGE_KEY = 'bps_auth';
const MAX_TIMEOUT_MS = 2_147_483_647;
const ROLES: Role[] = ['ADMIN', 'SALE', 'STAFF', 'DELIVERY'];

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private platformId = inject(PLATFORM_ID);
  private router = inject(Router);
  private roleService = inject(RoleService);
  private expiryTimer: ReturnType<typeof setTimeout> | null = null;

  readonly role = signal<Role | null>(null);
  readonly name = signal<string | null>(null);
  readonly username = signal<string | null>(null);
  readonly token = signal<string | null>(null);
  readonly isLoggedIn = computed(() => this.token() !== null && this.role() !== null);

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      this.restoreStoredSession();
    }
  }

  login(username: string, password: string, rememberMe = false): Observable<LoginResponse> {
    return this.http.post<LoginResponse>('/api/auth/login', { username, password, rememberMe }).pipe(
      tap((res) => {
        if (res.success && res.role && res.token) {
          this.setSession(
            { role: res.role, name: res.name, username: res.username ?? username, token: res.token },
            rememberMe
          );
        }
      })
    );
  }

  guestLogin(): Observable<LoginResponse> {
    return this.http.post<LoginResponse>('/api/auth/guest', {}).pipe(
      tap((res) => {
        if (res.success && res.role && res.token) {
          this.setSession({ role: res.role, name: res.name, username: null, token: res.token }, false);
        }
      })
    );
  }

  logout(): void {
    const token = this.token();
    this.clearSession();
    if (token) {
      this.http.post<void>('/api/auth/logout', {}, {
        headers: new HttpHeaders({ Authorization: `Bearer ${token}` })
      }).subscribe({ error: () => undefined });
    }
  }

  clearSession(): void {
    if (this.expiryTimer) {
      clearTimeout(this.expiryTimer);
      this.expiryTimer = null;
    }
    this.role.set(null);
    this.name.set(null);
    this.username.set(null);
    this.token.set(null);
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem(STORAGE_KEY);
      sessionStorage.removeItem(STORAGE_KEY);
    }
  }

  canAccess(
    page: 'form' | 'dashboard' | 'history' | 'customer' | 'add-staff' | 'staff-management'
  ): boolean {
    return this.roleService.canAccess(this.role(), page);
  }

  private setSession(
    session: { role: Role; name: string | null; username: string | null; token: string },
    rememberMe: boolean
  ): void {
    this.role.set(session.role);
    this.name.set(session.name);
    this.username.set(session.username);
    this.token.set(session.token);
    if (isPlatformBrowser(this.platformId)) {
      const storage = rememberMe ? localStorage : sessionStorage;
      const otherStorage = rememberMe ? sessionStorage : localStorage;
      storage.setItem(STORAGE_KEY, JSON.stringify(session));
      otherStorage.removeItem(STORAGE_KEY);
    }
    this.scheduleExpiry(session.token);
  }

  private scheduleExpiry(token: string): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    if (this.expiryTimer) {
      clearTimeout(this.expiryTimer);
      this.expiryTimer = null;
    }
    try {
      const payloadPart = token.split('.')[1];
      if (!payloadPart) {
        this.clearSession();
        return;
      }
      const base64 = payloadPart.replace(/-/g, '+').replace(/_/g, '/');
      const paddedBase64 = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
      const payload = JSON.parse(atob(paddedBase64)) as { exp?: number };
      if (!payload.exp || !Number.isFinite(payload.exp)) {
        this.clearSession();
        return;
      }
      const millisecondsUntilExpiry = payload.exp * 1000 - Date.now();
      if (millisecondsUntilExpiry <= 0) {
        this.expireSession();
        return;
      }
      this.expiryTimer = setTimeout(
        () => millisecondsUntilExpiry > MAX_TIMEOUT_MS
          ? this.scheduleExpiry(token)
          : this.expireSession(),
        Math.min(millisecondsUntilExpiry, MAX_TIMEOUT_MS)
      );
    } catch {
      this.clearSession();
    }
  }

  private expireSession(): void {
    this.clearSession();
    void this.router.navigate(['/login']);
  }

  private isStoredSession(
    value: unknown
  ): value is { role: Role; name: string | null; username: string | null; token: string } {
    if (!value || typeof value !== 'object') {
      return false;
    }
    const session = value as Record<string, unknown>;
    return typeof session['token'] === 'string'
      && typeof session['role'] === 'string'
      && ROLES.includes(session['role'] as Role)
      && (session['name'] === null || typeof session['name'] === 'string')
      && (session['username'] === null || typeof session['username'] === 'string');
  }

  private restoreStoredSession(): void {
    for (const storage of [localStorage, sessionStorage]) {
      const raw = storage.getItem(STORAGE_KEY);
      if (!raw) {
        continue;
      }
      let data: unknown;
      try {
        data = JSON.parse(raw);
      } catch {
        storage.removeItem(STORAGE_KEY);
        continue;
      }
      if (this.isStoredSession(data)) {
        this.setSession(data, storage === localStorage);
        return;
      }
      storage.removeItem(STORAGE_KEY);
    }
  }
}
