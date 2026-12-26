import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTooltipModule } from '@angular/material/tooltip';
import { SidebarComponent } from '../../shared/sidebar/sidebar.component';
import { PageShellComponent } from '../../shared/page-shell/page-shell.component';
import { UtilizationBarComponent } from '../../shared/shared.components';
import { AuthService } from '../../core/auth.service';
import { ApiService } from '../../core/api.service';
import { Budget } from '../../core/models';

@Component({
  selector: 'app-budget-list',
  standalone: true,
  imports: [
    CommonModule, RouterModule, FormsModule,
    MatTableModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatDialogModule, MatSnackBarModule, MatProgressSpinnerModule,
    MatPaginatorModule, MatTooltipModule,
    SidebarComponent, PageShellComponent, UtilizationBarComponent
  ],
  template: `
    <div class="app-shell">
      <app-sidebar></app-sidebar>
      <div class="main-content">
        <app-page-shell title="Budgets" subtitle="Manage department budget allocations" icon="account_balance_wallet">
          <div actions>
            <button mat-raised-button color="primary" routerLink="/budgets/new" *ngIf="canEdit()">
              <mat-icon>add</mat-icon> New Budget
            </button>
          </div>

          <!-- Filters -->
          <div class="card" style="margin-bottom:16px">
             <div class="filter-bar">
               <mat-form-field class="filter-field" appearance="outline">
                 <mat-label>Financial Year</mat-label>
                 <mat-select panelClass="professional-select-panel" [(ngModel)]="filterYear" (selectionChange)="loadBudgets()">
                   <mat-option class="all-option" value="">All Years</mat-option>
                   <mat-option *ngFor="let y of years" [value]="y">{{ y }}</mat-option>
                 </mat-select>
               </mat-form-field>
               <mat-form-field class="filter-field filter-field-compact" appearance="outline">
                 <mat-label>Status</mat-label>
                 <mat-select panelClass="professional-select-panel" [(ngModel)]="filterStatus" (selectionChange)="loadBudgets()">
                   <mat-option class="all-option" value="">All</mat-option>
                  <mat-option value="Active">Active</mat-option>
                  <mat-option value="Closed">Closed</mat-option>
                </mat-select>
              </mat-form-field>
            </div>
          </div>

          <!-- Loading -->
          <div class="loading-overlay" *ngIf="loading()"><mat-spinner diameter="40"></mat-spinner></div>

          <div class="table-wrap" *ngIf="!loading()">
            <table mat-table [dataSource]="budgets()" style="width:100%">
              <ng-container matColumnDef="title">
                <th mat-header-cell *matHeaderCellDef>Budget</th>
                <td mat-cell *matCellDef="let b">
                  <a [routerLink]="['/budgets', b._id]" class="link-primary">{{ b.title }}</a>
                  <div style="font-size:11px;color:var(--text-muted)">{{ b.quarter }} · {{ b.financialYear }}</div>
                </td>
              </ng-container>
              <ng-container matColumnDef="department">
                <th mat-header-cell *matHeaderCellDef>Department</th>
                <td mat-cell *matCellDef="let b">{{ b.departmentId?.name || '—' }}</td>
              </ng-container>
              <ng-container matColumnDef="allocated">
                <th mat-header-cell *matHeaderCellDef>Allocated (₹)</th>
                <td mat-cell *matCellDef="let b" class="amount">{{ b.allocatedAmount | number:'1.0-0' }}</td>
              </ng-container>
              <ng-container matColumnDef="spent">
                <th mat-header-cell *matHeaderCellDef>Spent (₹)</th>
                <td mat-cell *matCellDef="let b" class="amount">{{ b.totalSpent | number:'1.0-0' }}</td>
              </ng-container>
              <ng-container matColumnDef="utilization">
                <th mat-header-cell *matHeaderCellDef>Utilization</th>
                <td mat-cell *matCellDef="let b" style="min-width:160px">
                  <app-utilization-bar [pct]="b.utilizationPercentage"></app-utilization-bar>
                </td>
              </ng-container>
              <ng-container matColumnDef="period">
                <th mat-header-cell *matHeaderCellDef>Period</th>
                <td mat-cell *matCellDef="let b" style="font-size:12px;color:var(--text-secondary)">
                  {{ b.periodStartDate | date:'dd MMM yy' }} – {{ b.periodEndDate | date:'dd MMM yy' }}
                </td>
              </ng-container>
              <ng-container matColumnDef="status">
                <th mat-header-cell *matHeaderCellDef>Status</th>
                <td mat-cell *matCellDef="let b">
                  <span class="badge" [class]="b.status === 'Active' ? 'badge-success' : 'badge-acknowledged'">{{ b.status }}</span>
                </td>
              </ng-container>
              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef></th>
                <td mat-cell *matCellDef="let b">
                  <div style="display:flex;gap:4px">
                    <a mat-icon-button [routerLink]="['/budgets', b._id]" matTooltip="View"><mat-icon>visibility</mat-icon></a>
                    <a mat-icon-button [routerLink]="['/budgets', b._id, 'edit']" matTooltip="Edit" *ngIf="canEdit()"><mat-icon>edit</mat-icon></a>
                    <button mat-icon-button matTooltip="Delete" (click)="deleteBudget(b)" *ngIf="isAdmin()"><mat-icon style="color:var(--error)">delete</mat-icon></button>
                  </div>
                </td>
              </ng-container>

              <tr mat-header-row *matHeaderRowDef="columns"></tr>
              <tr mat-row *matRowDef="let row; columns: columns"></tr>
              <tr class="mat-mdc-row" *matNoDataRow>
                <td [attr.colspan]="columns.length">
                  <div class="empty-state"><mat-icon>folder_open</mat-icon><h3>No budgets found</h3><p>Create a budget to get started</p></div>
                </td>
              </tr>
            </table>
            <mat-paginator [length]="total()" [pageSize]="20" (page)="onPage($event)" showFirstLastButtons></mat-paginator>
          </div>
        </app-page-shell>
      </div>
    </div>
  `,
  styles: [`.link-primary { color:var(--primary);text-decoration:none;font-weight:500; } .link-primary:hover{text-decoration:underline;}`]
})
export class BudgetListComponent implements OnInit {
  columns = ['title', 'department', 'allocated', 'spent', 'utilization', 'period', 'status', 'actions'];
  budgets = signal<Budget[]>([]);
  total = signal(0);
  loading = signal(true);
  filterYear = '';
  filterStatus = 'Active';
  years = ['2024-25', '2023-24', '2022-23'];
  page = 1;

  isAdmin() { return this.auth.isAdmin(); }
  canEdit() { return this.auth.isAdmin() || this.auth.isFinanceOfficer(); }

  constructor(private auth: AuthService, private api: ApiService, private snack: MatSnackBar) {}
  ngOnInit() { this.loadBudgets(); }

  loadBudgets() {
    this.loading.set(true);
    const params: any = { page: this.page, limit: 20 };
    if (this.filterYear) params.financialYear = this.filterYear;
    if (this.filterStatus) params.status = this.filterStatus;
    this.api.getBudgets(params).subscribe({
      next: (res) => { this.budgets.set(res.data?.budgets || []); this.total.set(res.data?.total || 0); this.loading.set(false); },
      error: () => { this.loading.set(false); this.snack.open('Failed to load budgets', 'Close', { duration: 3000 }); }
    });
  }

  onPage(e: PageEvent) { this.page = e.pageIndex + 1; this.loadBudgets(); }

  deleteBudget(b: Budget) {
    if (!confirm(`Delete budget "${b.title}"? This cannot be undone.`)) return;
    this.api.deleteBudget(b._id).subscribe({
      next: () => { this.snack.open('Budget deleted', 'Close', { duration: 3000, panelClass: 'snack-success' }); this.loadBudgets(); },
      error: (e) => this.snack.open(e.error?.message || 'Delete failed', 'Close', { duration: 4000, panelClass: 'snack-error' })
    });
  }
}
