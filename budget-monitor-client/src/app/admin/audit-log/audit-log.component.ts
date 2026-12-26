import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatChipsModule } from '@angular/material/chips';
import { SidebarComponent } from '../../shared/sidebar/sidebar.component';
import { PageShellComponent } from '../../shared/page-shell/page-shell.component';
import { AlertBadgeComponent } from '../../shared/shared.components';
import { ApiService } from '../../core/api.service';

const ACTION_TYPES = ['CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT', 'ANOMALY_DETECTED', 'THRESHOLD_CHANGED', 'ALERT_ACKNOWLEDGED'];
const ENTITY_TYPES = ['Budget', 'Expenditure', 'User', 'Department', 'Alert', 'ThresholdConfig'];

@Component({
  selector: 'app-audit-log',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatTableModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatSelectModule, MatInputModule,
    MatDatepickerModule, MatNativeDateModule,
    MatSnackBarModule, MatProgressSpinnerModule,
    MatPaginatorModule, MatTooltipModule, MatChipsModule,
    SidebarComponent, PageShellComponent, AlertBadgeComponent
  ],
  template: `
    <div class="app-shell">
      <app-sidebar></app-sidebar>
      <div class="main-content">
        <app-page-shell title="Audit Logs" subtitle="Complete trail of all financial changes and system actions" icon="history">
          <!-- Filters -->
          <div class="card" style="margin-bottom:16px">
             <div class="filter-bar">
               <mat-form-field class="filter-field filter-field-compact" appearance="outline">
                 <mat-label>Entity</mat-label>
                 <mat-select panelClass="professional-select-panel" [(ngModel)]="filterEntity" (selectionChange)="load()">
                   <mat-option class="all-option" value="">All Entities</mat-option>
                  <mat-option *ngFor="let e of entityTypes" [value]="e">{{ e }}</mat-option>
                </mat-select>
              </mat-form-field>
               <mat-form-field class="filter-field filter-field-compact" appearance="outline">
                 <mat-label>Action</mat-label>
                 <mat-select panelClass="professional-select-panel" [(ngModel)]="filterAction" (selectionChange)="load()">
                   <mat-option class="all-option" value="">All Actions</mat-option>
                  <mat-option *ngFor="let a of actionTypes" [value]="a">{{ a }}</mat-option>
                </mat-select>
              </mat-form-field>
               <mat-form-field class="filter-field" appearance="outline">
                <mat-label>Performed By</mat-label>
                <input matInput [(ngModel)]="filterPerformedBy" (ngModelChange)="onFilterChange()" placeholder="User name...">
              </mat-form-field>
               <mat-form-field class="filter-field filter-field-date" appearance="outline">
                <mat-label>From Date</mat-label>
                <input matInput [matDatepicker]="dp1" [(ngModel)]="filterStartDate" (dateChange)="load()">
                <mat-datepicker-toggle matIconSuffix [for]="dp1"></mat-datepicker-toggle>
                <mat-datepicker #dp1></mat-datepicker>
              </mat-form-field>
               <mat-form-field class="filter-field filter-field-date" appearance="outline">
                <mat-label>To Date</mat-label>
                <input matInput [matDatepicker]="dp2" [(ngModel)]="filterEndDate" (dateChange)="load()">
                <mat-datepicker-toggle matIconSuffix [for]="dp2"></mat-datepicker-toggle>
                <mat-datepicker #dp2></mat-datepicker>
              </mat-form-field>
               <button mat-stroked-button class="filter-clear-button" (click)="clearFilters()">
                <mat-icon>filter_list_off</mat-icon> Clear
              </button>
            </div>
          </div>

          <div class="loading-overlay" *ngIf="loading()"><mat-spinner diameter="40"></mat-spinner></div>

          <div class="table-wrap" *ngIf="!loading()">
            <table mat-table [dataSource]="logs()" style="width:100%">
              <ng-container matColumnDef="timestamp">
                <th mat-header-cell *matHeaderCellDef>Timestamp</th>
                <td mat-cell *matCellDef="let l" style="white-space:nowrap;font-size:12px">{{ l.createdAt | date:'dd MMM yyyy, HH:mm:ss' }}</td>
              </ng-container>
              <ng-container matColumnDef="entity">
                <th mat-header-cell *matHeaderCellDef>Entity</th>
                <td mat-cell *matCellDef="let l">
                  <span class="badge badge-open">{{ l.entity }}</span>
                </td>
              </ng-container>
              <ng-container matColumnDef="action">
                <th mat-header-cell *matHeaderCellDef>Action</th>
                <td mat-cell *matCellDef="let l">
                  <app-alert-badge type="severity" [value]="actionSeverity(l.action)"></app-alert-badge>
                </td>
              </ng-container>
              <ng-container matColumnDef="performedBy">
                <th mat-header-cell *matHeaderCellDef>Performed By</th>
                <td mat-cell *matCellDef="let l">
                  <div style="font-weight:500">{{ l.performedByName || '—' }}</div>
                  <div style="font-size:11px;color:var(--text-muted)">{{ l.performedByRole || '—' }}</div>
                </td>
              </ng-container>
              <ng-container matColumnDef="department">
                <th mat-header-cell *matHeaderCellDef>Department</th>
                <td mat-cell *matCellDef="let l">{{ l.departmentId?.name || '—' }}</td>
              </ng-container>
              <ng-container matColumnDef="description">
                <th mat-header-cell *matHeaderCellDef>Description</th>
                <td mat-cell *matCellDef="let l" style="max-width:300px;font-size:12px">{{ l.description || '—' }}</td>
              </ng-container>
              <ng-container matColumnDef="details">
                <th mat-header-cell *matHeaderCellDef>Details</th>
                <td mat-cell *matCellDef="let l">
                  <button mat-icon-button matTooltip="View Changes" (click)="showDetails(l)" *ngIf="l.before || l.after">
                    <mat-icon>visibility</mat-icon>
                  </button>
                </td>
              </ng-container>

              <tr mat-header-row *matHeaderRowDef="columns"></tr>
              <tr mat-row *matRowDef="let r; columns: columns"></tr>
              <tr class="mat-mdc-row" *matNoDataRow>
                <td [attr.colspan]="columns.length">
                  <div class="empty-state"><mat-icon>history</mat-icon><h3>No audit logs found</h3></div>
                </td>
              </tr>
            </table>
            <mat-paginator [length]="total()" [pageSize]="pageSize" [pageSizeOptions]="[20, 50, 100]" (page)="onPage($event)" showFirstLastButtons></mat-paginator>
          </div>

          <!-- Details Dialog -->
          <div class="details-dialog" *ngIf="selectedLog()" @fadeIn>
            <div class="dialog-overlay" (click)="closeDetails()"></div>
            <div class="dialog-content" (click)="$event.stopPropagation()">
              <div class="dialog-header">
                <h3>Audit Log Details</h3>
                <button mat-icon-button (click)="closeDetails()"><mat-icon>close</mat-icon></button>
              </div>
              <div class="dialog-body">
                <div class="detail-row"><span class="detail-label">Action</span><span><app-alert-badge type="severity" [value]="actionSeverity(selectedLog()!.action)"></app-alert-badge></span></div>
                <div class="detail-row"><span class="detail-label">Entity</span><span>{{ selectedLog()!.entity }}</span></div>
                <div class="detail-row"><span class="detail-label">Entity ID</span><span><code>{{ selectedLog()!.entityId }}</code></span></div>
                <div class="detail-row"><span class="detail-label">Performed By</span><span>{{ selectedLog()!.performedByName }} ({{ selectedLog()!.performedByRole }})</span></div>
                <div class="detail-row"><span class="detail-label">Department</span><span>{{ selectedLog()!.departmentId?.name || '—' }}</span></div>
                <div class="detail-row"><span class="detail-label">Timestamp</span><span>{{ selectedLog()!.createdAt | date:'dd MMM yyyy, HH:mm:ss' }}</span></div>
                <div class="detail-row"><span class="detail-label">IP Address</span><span>{{ selectedLog()!.ipAddress || '—' }}</span></div>

                <div class="diff-section" *ngIf="selectedLog()!.before || selectedLog()!.after">
                  <h4 style="margin:16px 0 8px">Changes</h4>
                  <div class="diff-grid">
                    <div class="diff-col">
                      <h5>Before</h5>
                      <pre class="json-preview">{{ formatJson(selectedLog()!.before) }}</pre>
                    </div>
                    <div class="diff-col">
                      <h5>After</h5>
                      <pre class="json-preview">{{ formatJson(selectedLog()!.after) }}</pre>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </app-page-shell>
      </div>
    </div>
  `,
  styles: [`
    .details-dialog { position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;animation:fadeIn 0.2s; }
    @keyframes fadeIn { from{opacity:0} to{opacity:1} }
    .dialog-overlay { position:absolute;inset:0;background:rgba(0,0,0,0.4);backdrop-filter:blur(2px); }
    .dialog-content { position:relative;background:var(--surface);border-radius:12px;width:90%;max-width:900px;max-height:80vh;overflow:auto;box-shadow:var(--shadow-lg); }
    .dialog-header { display:flex;justify-content:space-between;align-items:center;padding:16px 20px;border-bottom:1px solid var(--border); }
    .dialog-body { padding:20px; }
    .detail-row { display:flex;gap:16px;padding:8px 0;border-bottom:1px solid var(--border);align-items:flex-start; }
    .detail-row:last-child { border-bottom:none; }
    .detail-label { width:140px;font-size:12px;font-weight:600;color:var(--text-muted);text-transform:uppercase;flex-shrink:0; }
    .diff-section { margin-top:16px; }
     .diff-grid { display:grid;grid-template-columns:1fr 1fr;gap:16px; }
     .diff-col h5 { font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:8px;text-transform:uppercase;letter-spacing:0.5px; }
     .json-preview { background:#f8fafc;border:1px solid var(--border);border-radius:8px;padding:12px;max-height:300px;overflow:auto;font-size:11px;font-family:monospace;white-space:pre-wrap;word-break:break-word; }
     code { background:var(--bg);padding:2px 6px;border-radius:4px;font-size:11px; }
     @media (max-width: 600px) {
       .details-dialog { padding:12px; }
       .dialog-content { width:100%; max-height:calc(100dvh - 24px); }
       .dialog-body { padding:16px; }
       .detail-row { flex-direction:column; gap:4px; }
       .detail-label { width:auto; }
       .diff-grid { grid-template-columns:1fr; }
     }
   `]
})
export class AuditLogComponent implements OnInit {
  columns = ['timestamp', 'entity', 'action', 'performedBy', 'department', 'description', 'details'];
  logs = signal<any[]>([]);
  total = signal(0);
  loading = signal(true);
  page = 1;
  pageSize = 20;
  selectedLog = signal<any>(null);

  filterEntity = '';
  filterAction = '';
  filterPerformedBy = '';
  filterStartDate = '';
  filterEndDate = '';

  actionTypes = ACTION_TYPES;
  entityTypes = ENTITY_TYPES;

  constructor(private api: ApiService, private snack: MatSnackBar) {}

  ngOnInit() { this.load(); }

  load() {
    this.loading.set(true);
    const params: any = { page: this.page, limit: this.pageSize };
    if (this.filterEntity) params.entity = this.filterEntity;
    if (this.filterAction) params.action = this.filterAction;
    if (this.filterPerformedBy) params.performedBy = this.filterPerformedBy;
    if (this.filterStartDate) params.startDate = this.filterStartDate;
    if (this.filterEndDate) params.endDate = this.filterEndDate;

    this.api.getAuditLogs(params).subscribe({
      next: (res) => { this.logs.set(res.data?.logs || []); this.total.set(res.data?.total || 0); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  onPage(e: PageEvent) { this.page = e.pageIndex + 1; this.pageSize = e.pageSize; this.load(); }

  onFilterChange() { this.page = 1; this.load(); }

  clearFilters() {
    this.filterEntity = '';
    this.filterAction = '';
    this.filterPerformedBy = '';
    this.filterStartDate = '';
    this.filterEndDate = '';
    this.page = 1;
    this.load();
  }

  showDetails(log: any) { this.selectedLog.set(log); }
  closeDetails() { this.selectedLog.set(null); }

  actionSeverity(action: string): 'Low' | 'Medium' | 'High' | 'Critical' {
    const map: Record<string, 'Low' | 'Medium' | 'High' | 'Critical'> = {
      'CREATE': 'Medium', 'UPDATE': 'Medium', 'DELETE': 'High',
      'LOGIN': 'Low', 'LOGOUT': 'Low',
      'ANOMALY_DETECTED': 'High', 'THRESHOLD_CHANGED': 'Critical', 'ALERT_ACKNOWLEDGED': 'Low'
    };
    return map[action] || 'Low';
  }

  formatJson(obj: any): string {
    if (!obj) return '—';
    try { return JSON.stringify(obj, null, 2); } catch { return String(obj); }
  }
}
