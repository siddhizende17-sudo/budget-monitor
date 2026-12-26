import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { SidebarComponent } from '../shared/sidebar/sidebar.component';
import { PageShellComponent } from '../shared/page-shell/page-shell.component';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [
    CommonModule, FormsModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatSelectModule, MatProgressSpinnerModule, MatSnackBarModule,
    SidebarComponent, PageShellComponent
  ],
  template: `
    <div class="app-shell">
      <app-sidebar></app-sidebar>
      <div class="main-content">
        <app-page-shell title="Reports" subtitle="Generate and download financial reports" icon="bar_chart">

          <!-- Filter Panel -->
          <div class="card" style="max-width:600px;margin-bottom:24px">
            <h3 style="margin-bottom:16px">Report Parameters</h3>
             <div class="filter-bar">
               <mat-form-field class="filter-field" appearance="outline">
                 <mat-label>Financial Year</mat-label>
                 <mat-select panelClass="professional-select-panel" [(ngModel)]="selectedYear" (selectionChange)="loadPreview()">
                   <mat-option class="all-option" value="">All Years</mat-option>
                  <mat-option *ngFor="let y of years()" [value]="y">{{ y }}</mat-option>
                </mat-select>
              </mat-form-field>
               <mat-form-field class="filter-field" appearance="outline" *ngIf="isAdmin()">
                 <mat-label>Department</mat-label>
                 <mat-select panelClass="professional-select-panel" [(ngModel)]="selectedDept" (selectionChange)="loadPreview()">
                   <mat-option class="all-option" value="">All Departments</mat-option>
                  <mat-option *ngFor="let d of departments()" [value]="d._id">{{ d.name }}</mat-option>
                </mat-select>
              </mat-form-field>
            </div>
          </div>

          <!-- Report Cards -->
          <div class="reports-grid">
            <div class="report-card">
              <div class="report-icon" style="background:linear-gradient(135deg,#1F3A5F,#2a5298)">
                <mat-icon>picture_as_pdf</mat-icon>
              </div>
              <div class="report-info">
                <h3>PDF Financial Report</h3>
                <p>Department-wise budget allocation, utilization summary, and balance in a formatted PDF document.</p>
                <ul class="report-features">
                  <li><mat-icon>check_circle</mat-icon> Department-wise breakdown</li>
                  <li><mat-icon>check_circle</mat-icon> Utilization status indicators</li>
                  <li><mat-icon>check_circle</mat-icon> Grand total summary</li>
                </ul>
              </div>
               <button mat-raised-button color="primary" (click)="downloadPDF()" [disabled]="downloading()">
                <mat-spinner *ngIf="downloading()" diameter="18"></mat-spinner>
                <mat-icon *ngIf="!downloading()">download</mat-icon>
                {{ downloading() ? 'Generating...' : 'Download PDF' }}
              </button>
            </div>

            <div class="report-card">
              <div class="report-icon" style="background:linear-gradient(135deg,#3A7373,#4d9a9a)">
                <mat-icon>table_chart</mat-icon>
              </div>
              <div class="report-info">
                <h3>CSV Data Export</h3>
                <p>Machine-readable CSV with all department budget data suitable for Excel, Google Sheets, or further analysis.</p>
                <ul class="report-features">
                  <li><mat-icon>check_circle</mat-icon> All departments in one file</li>
                  <li><mat-icon>check_circle</mat-icon> Filterable by financial year</li>
                  <li><mat-icon>check_circle</mat-icon> Excel & Sheets compatible</li>
                </ul>
              </div>
              <button mat-raised-button color="accent" (click)="downloadCSV()">
                <mat-icon>download</mat-icon> Download CSV
              </button>
            </div>
          </div>

          <!-- Preview Table -->
          <div class="card" style="margin-top:24px" *ngIf="reportData().length">
            <div class="card-header">
              <h3>Report Preview — {{ selectedYear || 'All Years' }}</h3>
              <span style="font-size:12px;color:var(--text-muted)">{{ reportData().length }} departments</span>
            </div>
            <div style="overflow-x:auto">
              <table style="width:100%;border-collapse:collapse">
                <thead>
                  <tr style="background:#f8fafc">
                    <th class="rth">Department</th>
                    <th class="rth">Code</th>
                    <th class="rth">Allocated (₹)</th>
                    <th class="rth">Spent (₹)</th>
                    <th class="rth">Balance (₹)</th>
                    <th class="rth">Utilization</th>
                    <th class="rth">Status</th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let d of reportData()" class="tr-row">
                    <td class="rtd">{{ d.deptName }}</td>
                    <td class="rtd"><code>{{ d.deptCode }}</code></td>
                    <td class="rtd amount">{{ d.totalAllocated | number:'1.0-0' }}</td>
                    <td class="rtd amount">{{ d.totalSpent | number:'1.0-0' }}</td>
                    <td class="rtd amount" [style.color]="d.balance < 0 ? 'var(--error)' : 'var(--success)'">{{ d.balance | number:'1.0-0' }}</td>
                    <td class="rtd">
                      <div style="display:flex;align-items:center;gap:8px">
                        <div style="flex:1;height:6px;background:var(--border);border-radius:4px;overflow:hidden">
                          <div style="height:100%;border-radius:4px" [style.width.%]="Math.min(d.utilizationPercentage,100)" [style.background]="utilColor(d.utilizationPercentage)"></div>
                        </div>
                        <span style="font-size:12px;font-weight:600;min-width:42px">{{ d.utilizationPercentage }}%</span>
                      </div>
                    </td>
                    <td class="rtd">
                      <span class="badge" [class]="utilizationBadge(d.utilizationPercentage)">{{ utilizationLabel(d.utilizationPercentage) }}</span>
                    </td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr>
                    <td class="rtd"><strong>All Departments</strong></td>
                    <td class="rtd">—</td>
                    <td class="rtd amount"><strong>{{ reportTotals()?.totalAllocated | number:'1.0-0' }}</strong></td>
                    <td class="rtd amount"><strong>{{ reportTotals()?.totalSpent | number:'1.0-0' }}</strong></td>
                    <td class="rtd amount"><strong>{{ reportTotals()?.balance | number:'1.0-0' }}</strong></td>
                    <td class="rtd"><strong>{{ reportTotals()?.utilizationPercentage }}%</strong></td>
                    <td class="rtd">Summary</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          <div class="loading-overlay" *ngIf="loadingPreview()"><mat-spinner diameter="40"></mat-spinner></div>
          <div class="card empty-state" *ngIf="!loadingPreview() && !reportData().length">
            <mat-icon>bar_chart</mat-icon>
            <p>No budget data is available for the selected filters.</p>
          </div>
        </app-page-shell>
      </div>
    </div>
  `,
  styles: [`
    .reports-grid { display:grid;grid-template-columns:repeat(auto-fit,minmax(380px,1fr));gap:20px;margin-bottom:0; }
    .report-card { background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:24px;display:flex;flex-direction:column;gap:16px; }
    .report-icon { width:56px;height:56px;border-radius:12px;display:flex;align-items:center;justify-content:center; mat-icon{color:white;font-size:28px;width:28px;height:28px;} }
    .report-info h3 { margin-bottom:6px; }
    .report-info p { font-size:13px;color:var(--text-secondary);line-height:1.6; }
    .report-features { list-style:none;display:flex;flex-direction:column;gap:6px;margin-top:10px; li{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--text-secondary); mat-icon{font-size:14px;color:var(--success);width:14px;height:14px;}} }
    .rth { padding:10px 12px;font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;color:var(--text-secondary);text-align:left;border-bottom:1px solid var(--border); }
     .rtd { padding:12px 12px;border-bottom:1px solid var(--border);font-size:13px;vertical-align:middle; }
     .tr-row:hover { background:#f8fafc; }
     .tr-row:last-child td { border-bottom:none; }
     .amount { font-variant-numeric:tabular-nums; }
     @media (max-width: 600px) {
       .reports-grid { grid-template-columns:1fr; }
       .report-card { padding:18px; }
       .report-card > button { width:100%; }
     }
   `]
})
export class ReportsComponent implements OnInit {
  Math = Math;
  selectedYear = '';
  selectedDept = '';
  years = signal<string[]>([]);
  departments = signal<any[]>([]);
  reportData = signal<any[]>([]);
  reportTotals = signal<any>(null);
  downloading = signal(false);
  loadingPreview = signal(false);
  isAdmin = () => this.auth.isAdmin();

  constructor(private api: ApiService, private auth: AuthService, private snack: MatSnackBar) {}

  ngOnInit() {
    if (this.isAdmin()) {
      this.api.getDepartments().subscribe(res => this.departments.set(res.data?.departments || []));
    }
    this.loadPreview();
  }

  loadPreview() {
    this.loadingPreview.set(true);
    const params: any = {};
    if (this.selectedYear) params.financialYear = this.selectedYear;
    if (this.selectedDept) params.departmentId = this.selectedDept;
    this.api.getDashboardReport(params).subscribe({
      next: (res) => {
        this.years.set(res.data?.financialYears || []);
        this.reportData.set(res.data?.departmentSummaries || []);
        this.reportTotals.set(res.data?.grandTotal || null);
        this.loadingPreview.set(false);
      },
      error: () => {
        this.loadingPreview.set(false);
        this.snack.open('Report data could not be loaded. Please try again.', 'Close', { duration: 4000 });
      }
    });
  }

  downloadPDF() {
    this.downloading.set(true);
    const token = localStorage.getItem('bm_token');
    const params: any = {};
    if (this.selectedYear) params.financialYear = this.selectedYear;
    if (this.selectedDept) params.departmentId = this.selectedDept;
    const url = this.api.getReportPDFUrl(params);
    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.blob())
      .then(blob => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `budget-report-${this.selectedYear || 'all'}.pdf`;
        a.click();
        this.downloading.set(false);
      })
      .catch(() => { this.downloading.set(false); this.snack.open('PDF generation failed', 'Close', { duration: 3000 }); });
  }

  downloadCSV() {
    const token = localStorage.getItem('bm_token');
    const params: any = {};
    if (this.selectedYear) params.financialYear = this.selectedYear;
    if (this.selectedDept) params.departmentId = this.selectedDept;
    const url = this.api.getReportCSVUrl(params);
    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.blob())
      .then(blob => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `budget-report-${this.selectedYear || 'all'}.csv`;
        a.click();
      })
      .catch(() => this.snack.open('CSV export failed', 'Close', { duration: 3000 }));
  }

  utilColor(pct: number): string { return pct < 40 ? '#E0A93A' : pct > 100 ? '#C0392B' : '#2E8B57'; }
  utilizationBadge(pct: number): string { return pct < 40 ? 'badge badge-medium' : pct > 100 ? 'badge badge-high' : 'badge badge-success'; }
  utilizationLabel(pct: number): string { return pct < 40 ? 'Under-utilized' : pct > 100 ? 'Overspent' : 'On Track'; }
}
