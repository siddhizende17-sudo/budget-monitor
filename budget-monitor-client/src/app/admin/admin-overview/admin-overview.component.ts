import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { SidebarComponent } from '../../shared/sidebar/sidebar.component';
import { PageShellComponent } from '../../shared/page-shell/page-shell.component';
import { ApiService } from '../../core/api.service';

@Component({
  selector: 'app-admin-overview',
  standalone: true,
  imports: [CommonModule, RouterModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule, MatSnackBarModule, SidebarComponent, PageShellComponent],
  template: `
    <div class="app-shell">
      <app-sidebar></app-sidebar>
      <div class="main-content">
        <app-page-shell title="Admin Panel" subtitle="Platform administration and configuration" icon="admin_panel_settings">
          <div actions>
            <button mat-stroked-button (click)="triggerSweep()" [disabled]="sweeping()">
              <mat-icon>sync</mat-icon> {{ sweeping() ? 'Running...' : 'Run Anomaly Sweep' }}
            </button>
          </div>

          <div class="loading-overlay" *ngIf="loading()"><mat-spinner diameter="40"></mat-spinner></div>

          <ng-container *ngIf="!loading()">
            <div class="kpi-grid">
              <div class="kpi-card kpi-accent">
                <span class="kpi-label">Total Allocated</span>
                <span class="kpi-value">₹{{ formatCr(stats()?.totalAllocated) }}</span>
              </div>
              <div class="kpi-card">
                <span class="kpi-label">Total Spent</span>
                <span class="kpi-value">₹{{ formatCr(stats()?.totalSpent) }}</span>
                <span class="kpi-sub">{{ stats()?.overallUtilization }}% utilization</span>
              </div>
              <div class="kpi-card" [class]="(stats()?.openAlerts > 0) ? 'kpi-card kpi-warning' : 'kpi-card kpi-success'">
                <span class="kpi-label">Open Alerts</span>
                <span class="kpi-value">{{ stats()?.openAlerts ?? 0 }}</span>
              </div>
              <div class="kpi-card">
                <span class="kpi-label">Active Budgets</span>
                <span class="kpi-value">{{ stats()?.totalBudgets ?? 0 }}</span>
              </div>
              <div class="kpi-card">
                <span class="kpi-label">Active Users</span>
                <span class="kpi-value">{{ stats()?.totalUsers ?? 0 }}</span>
              </div>
            </div>

            <!-- Admin Nav Cards -->
             <div class="admin-nav-grid">
              <a class="admin-nav-card" routerLink="/admin/users">
                <mat-icon>manage_accounts</mat-icon>
                <div><h3>User Management</h3><p>Create, edit, and deactivate platform users</p></div>
                <mat-icon class="arrow">arrow_forward</mat-icon>
              </a>
              <a class="admin-nav-card" routerLink="/admin/departments">
                <mat-icon>domain</mat-icon>
                <div><h3>Departments</h3><p>Manage organizational departments and heads</p></div>
                <mat-icon class="arrow">arrow_forward</mat-icon>
              </a>
              <a class="admin-nav-card" routerLink="/admin/thresholds">
                <mat-icon>tune</mat-icon>
                <div><h3>Anomaly Thresholds</h3><p>Configure detection rules and sensitivity</p></div>
                <mat-icon class="arrow">arrow_forward</mat-icon>
              </a>
              <a class="admin-nav-card" routerLink="/admin/audit-logs">
                <mat-icon>history</mat-icon>
                <div><h3>Audit Logs</h3><p>Complete trail of all financial changes</p></div>
                <mat-icon class="arrow">arrow_forward</mat-icon>
              </a>
            </div>
          </ng-container>
        </app-page-shell>
      </div>
    </div>
  `,
  styles: [`
     .admin-nav-card {
      display:flex;align-items:center;gap:14px;padding:20px;border-radius:12px;
      background:var(--surface);border:1px solid var(--border);text-decoration:none;
      transition:all 0.2s;color:var(--text-primary);
      mat-icon:first-child{font-size:28px;color:var(--secondary);}
      div h3{font-size:14px;margin-bottom:4px;}
      div p{font-size:12px;color:var(--text-muted);}
      .arrow{margin-left:auto;color:var(--text-muted);font-size:18px;}
       &:hover{box-shadow:var(--shadow);transform:translateY(-2px);border-color:var(--secondary);}
     }
     .admin-nav-grid { display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px;margin-top:8px; }
     @media (max-width: 600px) {
       .admin-nav-grid { grid-template-columns:1fr; }
     }
   `]
})
export class AdminOverviewComponent implements OnInit {
  stats = signal<any>(null);
  loading = signal(true);
  sweeping = signal(false);

  constructor(private api: ApiService, private snack: MatSnackBar) {}

  ngOnInit() {
    this.api.getPlatformStats().subscribe({
      next: (res) => { this.stats.set(res.data); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  triggerSweep() {
    this.sweeping.set(true);
    this.api.triggerSweep().subscribe({
      next: () => { this.sweeping.set(false); this.snack.open('Anomaly sweep triggered!', 'Close', { duration: 3000, panelClass: 'snack-success' }); },
      error: () => { this.sweeping.set(false); }
    });
  }

  formatCr(v: number): string {
    if (!v) return '0';
    return v >= 10000000 ? `${(v/10000000).toFixed(1)}Cr` : v >= 100000 ? `${(v/100000).toFixed(1)}L` : v.toLocaleString('en-IN');
  }
}
