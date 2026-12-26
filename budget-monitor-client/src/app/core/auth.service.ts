import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap } from 'rxjs/operators';
import { Observable } from 'rxjs';
import { AuthState, User, ApiResponse } from './models';
import { API_BASE_URL } from './api.config';

const TOKEN_KEY = 'bm_token';
const USER_KEY = 'bm_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private _token = signal<string | null>(localStorage.getItem(TOKEN_KEY));
  private _user = signal<User | null>(this._loadUser());

  readonly token = this._token.asReadonly();
  readonly user = this._user.asReadonly();
  readonly isAuthenticated = computed(() => !!this._token());
  readonly isAdmin = computed(() => this._user()?.role === 'Admin');
  readonly isFinanceOfficer = computed(() => this._user()?.role === 'Finance Officer');
  readonly isDepartmentHead = computed(() => this._user()?.role === 'Department Head');

  constructor(private http: HttpClient, private router: Router) {}

  private _loadUser(): User | null {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }

  login(email: string, password: string): Observable<ApiResponse<AuthState>> {
    return this.http.post<ApiResponse<AuthState>>(`${API_BASE_URL}/auth/login`, { email, password }).pipe(
      tap((res) => {
        if (res.success && res.data) {
          this._token.set(res.data.token);
          this._user.set(res.data.user);
          localStorage.setItem(TOKEN_KEY, res.data.token);
          localStorage.setItem(USER_KEY, JSON.stringify(res.data.user));
        }
      })
    );
  }

  logout(): void {
    this._token.set(null);
    this._user.set(null);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this.router.navigate(['/login']);
  }

  getToken(): string | null { return this._token(); }
  getUser(): User | null { return this._user(); }

  getDashboardRoute(): string {
    switch (this._user()?.role) {
      case 'Admin': return '/dashboard';
      case 'Finance Officer': return '/dashboard';
      case 'Department Head': return '/dashboard';
      default: return '/login';
    }
  }
}
