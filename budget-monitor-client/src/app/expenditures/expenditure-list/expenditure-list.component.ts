import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute } from '@angular/router';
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
import { MatChipsModule } from '@angular/material/chips';
import { SidebarComponent } from '../../shared/sidebar/sidebar.component';
import { PageShellComponent } from '../../shared/page-shell/page-shell.component';
import { AuthService } from '../../core/auth.service';
import { ApiService } from '../../core/api.service';

const CATEGORIES = ['Personnel','Operations','Capital Expenditure','Research & Development','Infrastructure','IT & Technology','Training & Development','Travel & Logistics','Procurement','Grants & Subsidies','Miscellaneous'];

@Component({
  selector: 'app-expenditure-list',
  standalone: true,
  imports: [
    CommonModule, RouterModule, FormsModule,
    MatTableModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatSelectModule,
    MatSnackBarModule, MatProgressSpinnerModule,
    MatPaginatorModule, MatTooltipModule, MatChipsModule,
    SidebarComponent, PageShellComponent
  ],
  template: `
    <div class="app-shell">
      <app-sidebar></app-sidebar>
      <div class="main-content">
        <app-page-shell title="Expenditures" subtitle="Browse and manage expenditure transactions" icon="receipt_long">
          <div actions>
            <button mat-raised-button color="primary" routerLink="/expenditures/new">
              <mat-icon>add</mat-icon> Record Expenditure
            </button>
          </div>

          <!-- Filters -->
          <div class="card" style="margin-bottom:16px">
             <div class="filter-bar">
               <mat-form-field class="filter-field filter-field-wide" appearance="outline">
                 <mat-label>Expense Category</mat-label>
                 <mat-select panelClass="professional-select-panel" [(ngModel)]="filterCategory" (selectionChange)="load()">
                   <mat-option class="all-option" value="">All Categories</mat-option>
                  <mat-option *ngFor="let c of categories" [value]="c">{{ c }}</mat-option>
                </mat-select>
              </mat-form-field>
            </div>
          </div>

          <div class="loading-overlay" *ngIf="loading()"><mat-spinner diameter="40"></mat-spinner></div>

          <div class="table-wrap" *ngIf="!loading()">
            <table mat-table [dataSource]="expenditures()" style="width:100%">
              <ng-container matColumnDef="date">
                <th mat-header-cell *matHeaderCellDef>Date</th>
                <td mat-cell *matCellDef="let e" style="white-space:nowrap;font-size:12px">{{ e.transactionDate | date:'dd MMM yyyy' }}</td>
              </ng-container>
              <ng-container matColumnDef="description">
                <th mat-header-cell *matHeaderCellDef>Description</th>
                <td mat-cell *matCellDef="let e">
                  <div style="font-weight:500">{{ e.description }}</div>
                  <div style="font-size:11px;color:var(--text-muted)">{{ e.vendorName || '—' }} {{ e.invoiceNumber ? '· ' + e.invoiceNumber : '' }}</div>
                </td>
              </ng-container>
              <ng-container matColumnDef="category">
                <th mat-header-cell *matHeaderCellDef>Category</th>
                <td mat-cell *matCellDef="let e">
                  <span class="badge badge-open" style="font-size:10px">{{ e.expenseCategory }}</span>
                </td>
              </ng-container>
              <ng-container matColumnDef="budget">
                <th mat-header-cell *matHeaderCellDef>Budget</th>
                <td mat-cell *matCellDef="let e" style="font-size:12px">{{ e.budgetId?.title || '—' }}</td>
              </ng-container>
              <ng-container matColumnDef="amount">
                <th mat-header-cell *matHeaderCellDef>Amount (₹)</th>
                <td mat-cell *matCellDef="let e" class="amount" style="font-weight:600;color:var(--primary)">
                  {{ e.amountSpent | number:'1.0-0' }}
                </td>
              </ng-container>
              <ng-container matColumnDef="doc">
                <th mat-header-cell *matHeaderCellDef>Doc</th>
                <td mat-cell *matCellDef="let e">
                  <button *ngIf="e.supportingDocumentRef" mat-icon-button matTooltip="Download supporting document" [attr.aria-label]="'Download document for ' + e.description" (click)="downloadDocument(e)">
                    <mat-icon>download</mat-icon>
                  </button>
                </td>
              </ng-container>
              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef></th>
                <td mat-cell *matCellDef="let e">
                  <div style="display:flex;gap:4px">
                    <a mat-icon-button [routerLink]="['/expenditures', e._id, 'edit']" matTooltip="Edit"><mat-icon>edit</mat-icon></a>
                    <button mat-icon-button matTooltip="Delete" (click)="delete(e)" *ngIf="canDelete()"><mat-icon style="color:var(--error)">delete</mat-icon></button>
                  </div>
                </td>
              </ng-container>

              <tr mat-header-row *matHeaderRowDef="columns"></tr>
              <tr mat-row *matRowDef="let r; columns: columns"></tr>
              <tr class="mat-mdc-row" *matNoDataRow>
                <td [attr.colspan]="columns.length">
                  <div class="empty-state"><mat-icon>receipt_long</mat-icon><h3>No expenditures found</h3></div>
                </td>
              </tr>
            </table>
            <mat-paginator [length]="total()" [pageSize]="20" (page)="onPage($event)" showFirstLastButtons></mat-paginator>
          </div>
        </app-page-shell>
      </div>
    </div>
  `
})
export class ExpenditureListComponent implements OnInit {
  columns = ['date', 'description', 'category', 'budget', 'amount', 'doc', 'actions'];
  expenditures = signal<any[]>([]);
  total = signal(0);
  loading = signal(true);
  filterCategory = '';
  categories = CATEGORIES;
  page = 1;
  canDelete = () => this.auth.isAdmin() || this.auth.isFinanceOfficer();

  constructor(private auth: AuthService, private api: ApiService, private snack: MatSnackBar, private route: ActivatedRoute) {}

  ngOnInit() {
    this.route.queryParams.subscribe(params => {
      this.load();
    });
  }

  load() {
    this.loading.set(true);
    const params: any = { page: this.page, limit: 20 };
    if (this.filterCategory) params.category = this.filterCategory;
    this.api.getExpenditures(params).subscribe({
      next: (res) => { this.expenditures.set(res.data?.expenditures || []); this.total.set(res.data?.total || 0); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  onPage(e: PageEvent) { this.page = e.pageIndex + 1; this.load(); }

  downloadDocument(expenditure: any) {
    this.api.downloadExpenditureDocument(expenditure._id).subscribe({
      next: (blob) => {
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = expenditure.supportingDocumentName || `expenditure-${expenditure._id}`;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      },
      error: () => this.snack.open('Document download failed or access was denied.', 'Close', { duration: 4000 }),
    });
  }

  delete(e: any) {
    if (!confirm(`Delete this expenditure of ₹${e.amountSpent}?`)) return;
    this.api.deleteExpenditure(e._id).subscribe({
      next: () => { this.snack.open('Deleted', 'Close', { duration: 3000, panelClass: 'snack-success' }); this.load(); },
      error: (err) => this.snack.open(err.error?.message || 'Delete failed', 'Close', { duration: 4000, panelClass: 'snack-error' })
    });
  }
}
