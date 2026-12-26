import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule, MatCheckboxModule],
  template: `
    <div class="login-page">
      <!-- Left Panel -->
      <div class="login-hero">
        <div class="hero-content">
          <div class="hero-logo">
            <mat-icon>account_balance</mat-icon>
          </div>
          <h1>Budget Utilization<br>Monitoring System</h1>
          <p>AI-powered financial oversight for government departments — tracking allocations, expenditures, and anomalies in real time.</p>
          <div class="hero-features">
            <div class="feature" *ngFor="let f of features">
              <mat-icon>{{ f.icon }}</mat-icon>
              <span>{{ f.label }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Right Panel: Login Form -->
      <div class="login-form-panel">
        <div class="login-card">
          <div class="login-header">
            <h2>Sign In</h2>
            <p>Access your financial dashboard</p>
          </div>

          <div class="error-banner" *ngIf="error()">
            <mat-icon>error_outline</mat-icon>
            {{ error() }}
          </div>

          <form (ngSubmit)="onLogin()" #loginForm="ngForm">
            <mat-form-field appearance="outline">
              <mat-label>Email Address</mat-label>
              <mat-icon matPrefix>email</mat-icon>
              <input matInput type="email" name="email" [(ngModel)]="email" required placeholder="you@domain.gov.in">
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Password</mat-label>
              <mat-icon matPrefix>lock</mat-icon>
              <input matInput [type]="showPwd() ? 'text' : 'password'" name="password" [(ngModel)]="password" required>
              <button mat-icon-button matSuffix type="button" (click)="showPwd.update(v => !v)" [attr.aria-label]="showPwd() ? 'Hide password' : 'Show password'">
                <mat-icon>{{ showPwd() ? 'visibility_off' : 'visibility' }}</mat-icon>
              </button>
            </mat-form-field>

            <button mat-raised-button type="submit" class="login-btn" [disabled]="loading() || !email || !password">
              <mat-spinner *ngIf="loading()" diameter="20"></mat-spinner>
              <mat-icon *ngIf="!loading()">login</mat-icon>
              {{ loading() ? 'Signing In...' : 'Sign In' }}
            </button>
          </form>

          <div class="demo-credentials">
            <p class="demo-title">Demo Credentials</p>
            <div class="cred-list">
              <div class="cred-item" *ngFor="let c of demoCredentials" (click)="fillCred(c)">
                <div class="cred-role">{{ c.role }}</div>
                <div class="cred-email">{{ c.email }}</div>
              </div>
            </div>
            <p class="cred-hint">Click a credential to auto-fill. Password: see README</p>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .login-page {
      display: flex;
      min-height: 100vh;
      background: var(--bg);
    }

    /* Hero Panel */
    .login-hero {
      flex: 1;
      background: linear-gradient(135deg, var(--primary) 0%, #2a5298 60%, var(--secondary) 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 48px;
      position: relative;
      overflow: hidden;
      &::before {
        content: '';
        position: absolute; inset: 0;
        background: url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.03'%3E%3Ccircle cx='30' cy='30' r='20'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E");
      }
    }

    .hero-content { position: relative; max-width: 480px; }

    .hero-logo {
      width: 72px; height: 72px;
      background: rgba(255,255,255,0.15);
      border-radius: 16px;
      display: flex; align-items: center; justify-content: center;
      margin-bottom: 24px;
      mat-icon { font-size: 40px; width: 40px; height: 40px; color: var(--accent); }
    }

    .hero-content h1 {
      font-size: 34px; font-weight: 700;
      color: white; line-height: 1.2;
      margin-bottom: 16px;
    }

    .hero-content p {
      color: rgba(255,255,255,0.75);
      font-size: 15px; line-height: 1.7;
      margin-bottom: 36px;
    }

    .hero-features { display: flex; flex-direction: column; gap: 12px; }

    .feature {
      display: flex; align-items: center; gap: 12px;
      color: rgba(255,255,255,0.85); font-size: 14px;
      mat-icon { color: var(--accent); font-size: 20px; }
    }

    /* Form Panel */
    .login-form-panel {
      width: 460px;
      display: flex; align-items: center; justify-content: center;
      padding: 48px 40px;
      background: var(--surface);
    }

    .login-card { width: 100%; max-width: 380px; }

    .login-header {
      margin-bottom: 28px;
      h2 { font-size: 26px; color: var(--primary); margin-bottom: 6px; }
      p { color: var(--text-secondary); font-size: 14px; }
    }

    .error-banner {
      display: flex; align-items: center; gap: 8px;
      background: #fde8e8; color: var(--error);
      border-radius: 8px; padding: 12px 16px;
      font-size: 13px; margin-bottom: 20px;
      mat-icon { font-size: 18px; }
    }

    form {
      display: flex; flex-direction: column; gap: 16px;
    }

    .login-btn {
      background: var(--primary) !important;
      color: white !important;
      height: 48px;
      font-size: 15px !important;
      font-weight: 600 !important;
      display: flex; align-items: center; gap: 8px;
      border-radius: 8px !important;
      mat-spinner { --mdc-circular-progress-active-indicator-color: white; }
    }

    .demo-credentials {
      margin-top: 28px;
      padding-top: 20px;
      border-top: 1px solid var(--border);
    }

    .demo-title { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.6px; color: var(--text-muted); margin-bottom: 10px; }

    .cred-list { display: flex; flex-direction: column; gap: 6px; }

    .cred-item {
      display: flex; align-items: center; justify-content: space-between;
      padding: 10px 12px; border-radius: 8px;
      border: 1px solid var(--border);
      cursor: pointer; transition: all 0.15s ease;
      &:hover { background: var(--bg); border-color: var(--primary); }
    }

    .cred-role { font-size: 12px; font-weight: 600; color: var(--primary); }
    .cred-email { font-size: 11px; color: var(--text-muted); font-family: monospace; }
    .cred-hint { font-size: 11px; color: var(--text-muted); margin-top: 8px; }

     @media (max-width: 768px) {
       .login-page { flex-direction: column; }
       .login-hero { min-height: 200px; flex: none; padding:32px 24px; }
       .login-form-panel { width: 100%; padding: 32px 24px; }
     }
     @media (max-width: 480px) {
       .login-hero { min-height: 0; padding:24px 18px; }
       .hero-logo { width:56px; height:56px; margin-bottom:16px; }
       .hero-logo mat-icon { font-size:30px; width:30px; height:30px; }
       .hero-content h1 { font-size:26px; }
       .hero-content p { font-size:13px; margin-bottom:20px; }
       .hero-features { gap:8px; }
       .feature { font-size:12px; }
       .login-form-panel { padding:24px 18px; }
       .login-header { margin-bottom:20px; }
       .login-header h2 { font-size:23px; }
     }
   `]
})
export class LoginComponent {
  email = '';
  password = '';
  loading = signal(false);
  error = signal('');
  showPwd = signal(false);

  features = [
    { icon: 'analytics', label: 'Real-time budget utilization tracking' },
    { icon: 'warning_amber', label: 'Automated anomaly detection & alerts' },
    { icon: 'people', label: 'Role-based access — Admin, Finance, Dept Head' },
    { icon: 'download', label: 'Downloadable PDF & CSV financial reports' },
  ];

  demoCredentials = [
    { role: 'Admin', email: 'admin@budgetmonitor.gov.in' },
    { role: 'Finance Officer', email: 'finance@budgetmonitor.gov.in' },
    { role: 'Dept Head (Health)', email: 'head.health@budgetmonitor.gov.in' },
  ];

  constructor(private auth: AuthService, private router: Router) {}

  fillCred(c: { role: string; email: string }) {
    this.email = c.email;
    this.password = c.role === 'Admin' ? 'Admin@1234' : c.role === 'Finance Officer' ? 'Finance@1234' : 'Health@1234';
  }

  onLogin() {
    if (!this.email || !this.password) return;
    this.loading.set(true);
    this.error.set('');
    this.auth.login(this.email, this.password).subscribe({
      next: (res) => {
        this.loading.set(false);
        if (res.success) this.router.navigate(['/dashboard']);
        else this.error.set(res.message || 'Login failed.');
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err.error?.message || 'Unable to connect to server. Please check that the backend is running.');
      }
    });
  }
}
