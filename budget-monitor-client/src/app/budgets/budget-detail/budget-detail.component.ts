import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { SidebarComponent } from '../../shared/sidebar/sidebar.component';
import { PageShellComponent } from '../../shared/page-shell/page-shell.component';
import { UtilizationBarComponent } from '../../shared/shared.components';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-budget-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule, SidebarComponent, PageShellComponent, UtilizationBarComponent],
  template: `
    <div class="app-shell">
      <app-sidebar></app-sidebar>
      <div class="main-content">
        <app-page-shell [title]="budget()?.title || 'Budget Detail'" icon="account_balance_wallet">
          <div actions>
            <button mat-button routerLink="/budgets"><mat-icon>arrow_back</mat-icon> Back</button>
            <a mat-stroked-button [routerLink]="['/budgets', budget()?._id, 'edit']" *ngIf="canEdit()"><mat-icon>edit</mat-icon> Edit</a>
          </div>

          <div class="loading-overlay" *ngIf="loading()"><mat-spinner diameter="40"></mat-spinner></div>

          <ng-container *ngIf="!loading() && budget()">
            <div class="kpi-grid" style="margin-bottom:20px">
              <div class="kpi-card kpi-accent">
                <span class="kpi-label">Allocated</span>
                <span class="kpi-value">₹{{ budget()!.allocatedAmount | number:'1.0-0' }}</span>
              </div>
              <div class="kpi-card">
                <span class="kpi-label">Total Spent</span>
                <span class="kpi-value">₹{{ budget()!.totalSpent | number:'1.0-0' }}</span>
              </div>
              <div class="kpi-card" [class]="utilizationClass()">
                <span class="kpi-label">Utilization</span>
                <span class="kpi-value">{{ budget()!.utilizationPercentage | number:'1.1-1' }}%</span>
              </div>
              <div class="kpi-card">
                <span class="kpi-label">Balance</span>
                <span class="kpi-value">₹{{ (budget()!.allocatedAmount - budget()!.totalSpent) | number:'1.0-0' }}</span>
              </div>
            </div>

            <div class="card" style="margin-bottom:16px">
              <h3 style="margin-bottom:12px">Utilization Progress</h3>
              <app-utilization-bar [pct]="budget()!.utilizationPercentage"></app-utilization-bar>
            </div>

            <div class="card">
              <div class="card-header"><h3>Budget Details</h3></div>
              <div class="detail-grid">
                <div class="detail-row"><span class="detail-label">Department</span><span>{{ budget()!.departmentId?.name }}</span></div>
                <div class="detail-row"><span class="detail-label">Financial Year</span><span>{{ budget()!.financialYear }}</span></div>
                <div class="detail-row"><span class="detail-label">Quarter</span><span>{{ budget()!.quarter }}</span></div>
                <div class="detail-row"><span class="detail-label">Period</span><span>{{ budget()!.periodStartDate | date }} – {{ budget()!.periodEndDate | date }}</span></div>
                <div class="detail-row"><span class="detail-label">Status</span><span class="badge" [class]="budget()!.status === 'Active' ? 'badge-success' : 'badge-acknowledged'">{{ budget()!.status }}</span></div>
                <div class="detail-row"><span class="detail-label">Created By</span><span>{{ budget()!.createdBy?.name || '—' }}</span></div>
                <div class="detail-row" *ngIf="budget()!.description"><span class="detail-label">Description</span><span>{{ budget()!.description }}</span></div>
              </div>

              <div class="form-actions" style="margin-top:16px">
                <a mat-raised-button color="primary" [routerLink]="['/expenditures']" [queryParams]="{budgetId: budget()?._id}">
                  <mat-icon>receipt_long</mat-icon> View Expenditures
                </a>
                <a mat-stroked-button [routerLink]="['/expenditures', 'new']" [queryParams]="{budgetId: budget()?._id}" *ngIf="canEdit()">
                  <mat-icon>add</mat-icon> Record Expenditure
                </a>
              </div>
            </div>
          </ng-container>
        </app-page-shell>
      </div>
    </div>
  `,
  styles: [`
    .detail-grid { display:flex; flex-direction:column; gap:12px; }
     .detail-row { display:flex; gap:16px; align-items:center; padding:8px 0; border-bottom:1px solid var(--border); }
     .detail-row:last-child { border-bottom:none; }
     .detail-label { width:150px; font-size:12px; font-weight:600; color:var(--text-muted); text-transform:uppercase; flex-shrink:0; }
     @media (max-width: 600px) {
       .detail-row { align-items:flex-start; flex-direction:column; gap:4px; }
       .detail-label { width:auto; }
     }
   `]
})
export class BudgetDetailComponent implements OnInit {
  budget = signal<any>(null);
  loading = signal(true);
  canEdit = () => this.auth.isAdmin() || this.auth.isFinanceOfficer();
  utilizationClass = () => {
    const u = this.budget()?.utilizationPercentage || 0;
    return u < 40 ? 'kpi-card kpi-warning' : u > 100 ? 'kpi-card kpi-danger' : 'kpi-card kpi-success';
  };

  constructor(private api: ApiService, private auth: AuthService, private route: ActivatedRoute) {}
  ngOnInit() {
    this.api.getBudget(this.route.snapshot.params['id']).subscribe({
      next: (res) => { this.budget.set(res.data?.budget); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }
}
