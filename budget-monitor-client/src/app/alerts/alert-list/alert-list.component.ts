import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { SidebarComponent } from '../../shared/sidebar/sidebar.component';
import { PageShellComponent } from '../../shared/page-shell/page-shell.component';
import { AlertBadgeComponent } from '../../shared/shared.components';
import { AuthService } from '../../core/auth.service';
import { ApiService } from '../../core/api.service';

@Component({
  selector: 'app-alert-list',
  standalone: true,
  imports: [
    CommonModule, RouterModule, FormsModule,
    MatTableModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatSelectModule,
    MatSnackBarModule, MatProgressSpinnerModule,
    MatPaginatorModule, MatTooltipModule, MatDialogModule,
    SidebarComponent, PageShellComponent, AlertBadgeComponent
  ],
  template: `
    <div class="app-shell">
      <app-sidebar></app-sidebar>
      <div class="main-content">
        <app-page-shell title="Alerts" subtitle="Monitor anomalies and budget risks" icon="notifications_active">
          <div actions>
            <div class="kpi-mini" [class]="openAlerts() > 0 ? 'kpi-mini-warn' : 'kpi-mini-ok'">
              <mat-icon>{{ openAlerts() > 0 ? 'warning_amber' : 'check_circle' }}</mat-icon>
              {{ openAlerts() }} Open Alert{{ openAlerts() !== 1 ? 's' : '' }}
            </div>
          </div>

          <!-- Summary Cards -->
          <div class="kpi-grid" style="margin-bottom:16px">
            <div class="kpi-card" *ngFor="let t of alertsByType()">
              <span class="kpi-label">{{ t._id }}</span>
              <span class="kpi-value" style="font-size:22px">{{ t.count }}</span>
            </div>
          </div>

          <!-- Filters -->
          <div class="card" style="margin-bottom:16px">
             <div class="filter-bar">
               <mat-form-field class="filter-field filter-field-compact" appearance="outline">
                 <mat-label>Status</mat-label>
                 <mat-select panelClass="professional-select-panel" [(ngModel)]="filterStatus" (selectionChange)="load()">
                   <mat-option class="all-option" value="">All</mat-option>
                  <mat-option value="Open">Open</mat-option>
                  <mat-option value="Acknowledged">Acknowledged</mat-option>
                  <mat-option value="Resolved">Resolved</mat-option>
                </mat-select>
              </mat-form-field>
               <mat-form-field class="filter-field" appearance="outline">
                 <mat-label>Alert Type</mat-label>
                 <mat-select panelClass="professional-select-panel" [(ngModel)]="filterType" (selectionChange)="load()">
                   <mat-option class="all-option" value="">All Types</mat-option>
                  <mat-option value="Under-utilization">Under-utilization</mat-option>
                  <mat-option value="Overspending">Overspending</mat-option>
                  <mat-option value="Spending Spike">Spending Spike</mat-option>
                </mat-select>
              </mat-form-field>
               <mat-form-field class="filter-field filter-field-compact" appearance="outline">
                 <mat-label>Severity</mat-label>
                 <mat-select panelClass="professional-select-panel" [(ngModel)]="filterSeverity" (selectionChange)="load()">
                   <mat-option class="all-option" value="">All</mat-option>
                  <mat-option value="Low">Low</mat-option>
                  <mat-option value="Medium">Medium</mat-option>
                  <mat-option value="High">High</mat-option>
                  <mat-option value="Critical">Critical</mat-option>
                </mat-select>
              </mat-form-field>
            </div>
          </div>

          <div class="loading-overlay" *ngIf="loading()"><mat-spinner diameter="40"></mat-spinner></div>

          <div class="table-wrap" *ngIf="!loading()">
            <table mat-table [dataSource]="alerts()" style="width:100%">
              <ng-container matColumnDef="severity">
                <th mat-header-cell *matHeaderCellDef>Severity</th>
                <td mat-cell *matCellDef="let a">
                  <app-alert-badge type="severity" [value]="a.severityLevel"></app-alert-badge>
                </td>
              </ng-container>
              <ng-container matColumnDef="type">
                <th mat-header-cell *matHeaderCellDef>Type</th>
                <td mat-cell *matCellDef="let a" style="font-weight:500">{{ a.alertType }}</td>
              </ng-container>
              <ng-container matColumnDef="department">
                <th mat-header-cell *matHeaderCellDef>Department</th>
                <td mat-cell *matCellDef="let a">{{ a.departmentId?.name || '—' }}</td>
              </ng-container>
              <ng-container matColumnDef="budget">
                <th mat-header-cell *matHeaderCellDef>Budget</th>
                <td mat-cell *matCellDef="let a" style="font-size:12px">{{ a.budgetId?.title || '—' }}</td>
              </ng-container>
              <ng-container matColumnDef="message">
                <th mat-header-cell *matHeaderCellDef>Details</th>
                <td mat-cell *matCellDef="let a" style="max-width:340px;font-size:12px;line-height:1.4">{{ a.message }}</td>
              </ng-container>
              <ng-container matColumnDef="status">
                <th mat-header-cell *matHeaderCellDef>Status</th>
                <td mat-cell *matCellDef="let a">
                  <app-alert-badge type="status" [value]="a.status"></app-alert-badge>
                </td>
              </ng-container>
              <ng-container matColumnDef="date">
                <th mat-header-cell *matHeaderCellDef>Date</th>
                <td mat-cell *matCellDef="let a" style="font-size:11px;white-space:nowrap">{{ a.createdAt | date:'dd MMM yyyy, HH:mm' }}</td>
              </ng-container>
              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef></th>
                <td mat-cell *matCellDef="let a">
                  <div style="display:flex;gap:4px">
                    <button mat-icon-button *ngIf="a.status === 'Open'" matTooltip="Acknowledge" (click)="acknowledge(a)">
                      <mat-icon style="color:var(--warning)">check</mat-icon>
                    </button>
                    <button mat-icon-button *ngIf="a.status !== 'Resolved'" matTooltip="Resolve" (click)="resolve(a)">
                      <mat-icon style="color:var(--success)">done_all</mat-icon>
                    </button>
                  </div>
                </td>
              </ng-container>

              <tr mat-header-row *matHeaderRowDef="columns"></tr>
              <tr mat-row *matRowDef="let r; columns: columns" [class]="r.severityLevel === 'Critical' ? 'row-critical' : ''"></tr>
              <tr class="mat-mdc-row" *matNoDataRow>
                <td [attr.colspan]="columns.length">
                  <div class="empty-state">
                    <mat-icon>check_circle</mat-icon>
                    <h3>No alerts</h3>
                    <p>All budgets are within normal parameters</p>
                  </div>
                </td>
              </tr>
            </table>
            <mat-paginator [length]="total()" [pageSize]="20" (page)="onPage($event)" showFirstLastButtons></mat-paginator>
          </div>
        </app-page-shell>
      </div>
    </div>
  `,
  styles: [`
    .kpi-mini { display:flex;align-items:center;gap:6px;padding:8px 16px;border-radius:20px;font-size:13px;font-weight:600; }
    .kpi-mini-warn { background:#fef9e7;color:var(--warning); }
    .kpi-mini-ok { background:#e8f5ee;color:var(--success); }
    .row-critical { background: rgba(192,57,43,0.04); }
  `]
})
export class AlertListComponent implements OnInit {
  columns = ['severity', 'type', 'department', 'budget', 'message', 'status', 'date', 'actions'];
  alerts = signal<any[]>([]);
  total = signal(0);
  loading = signal(true);
  openAlerts = signal(0);
  alertsByType = signal<any[]>([]);
  filterStatus = 'Open';
  filterType = '';
  filterSeverity = '';
  page = 1;

  constructor(private auth: AuthService, private api: ApiService, private snack: MatSnackBar) {}

  ngOnInit() {
    this.load();
    this.api.getAlertSummary().subscribe(res => {
      this.alertsByType.set(res.data?.byType || []);
      this.openAlerts.set(res.data?.openCount || 0);
    });
  }

  load() {
    this.loading.set(true);
    const params: any = { page: this.page, limit: 20 };
    if (this.filterStatus) params.status = this.filterStatus;
    if (this.filterType) params.alertType = this.filterType;
    if (this.filterSeverity) params.severityLevel = this.filterSeverity;
    this.api.getAlerts(params).subscribe({
      next: (res) => { this.alerts.set(res.data?.alerts || []); this.total.set(res.data?.total || 0); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  onPage(e: PageEvent) { this.page = e.pageIndex + 1; this.load(); }

  acknowledge(a: any) {
    this.api.acknowledgeAlert(a._id).subscribe({
      next: () => { this.snack.open('Alert acknowledged', 'Close', { duration: 3000, panelClass: 'snack-success' }); this.load(); },
      error: (e) => this.snack.open(e.error?.message || 'Failed', 'Close', { duration: 3000 })
    });
  }

  resolve(a: any) {
    const notes = prompt('Resolution notes (optional):') || '';
    this.api.resolveAlert(a._id, notes).subscribe({
      next: () => { this.snack.open('Alert resolved', 'Close', { duration: 3000, panelClass: 'snack-success' }); this.load(); this.openAlerts.update(n => Math.max(0, n - 1)); },
      error: (e) => this.snack.open(e.error?.message || 'Failed', 'Close', { duration: 3000 })
    });
  }
}
