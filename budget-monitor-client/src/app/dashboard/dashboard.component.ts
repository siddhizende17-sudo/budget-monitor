import { Component, OnInit, effect, signal, untracked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { forkJoin } from 'rxjs';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration, ChartData } from 'chart.js';
import { SidebarComponent } from '../shared/sidebar/sidebar.component';
import { PageShellComponent } from '../shared/page-shell/page-shell.component';
import { UtilizationBarComponent } from '../shared/shared.components';
import { AuthService } from '../core/auth.service';
import { ApiService } from '../core/api.service';
import { ThemeService } from '../core/theme.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterModule, MatIconModule, MatButtonModule,
    MatProgressSpinnerModule, MatSnackBarModule,
    SidebarComponent, PageShellComponent, UtilizationBarComponent,
    BaseChartDirective
  ],
  template: `
    <div class="app-shell">
      <app-sidebar></app-sidebar>

      <div class="main-content">
        <app-page-shell
          title="Dashboard"
          [subtitle]="subtitle()"
          icon="dashboard">
          <div actions>
            <label class="year-filter">
              <span>Financial year</span>
              <select [(ngModel)]="selectedYear" (change)="loadData()" [disabled]="loading()">
                 <option value="">All Years</option>
                <option *ngFor="let year of financialYears()" [value]="year">{{ year }}</option>
              </select>
            </label>
            <button mat-stroked-button (click)="loadData()" [disabled]="loading()">
              <mat-icon>refresh</mat-icon> Refresh
            </button>
          </div>

          <!-- Loading -->
          <div class="loading-overlay" *ngIf="loading()">
            <mat-spinner diameter="40"></mat-spinner>
            <p>Loading dashboard data...</p>
          </div>

          <ng-container *ngIf="!loading()">
            <!-- KPI Cards -->
            <div class="kpi-grid">
              <div class="kpi-card kpi-accent">
                <span class="kpi-label">Total Allocated</span>
                <span class="kpi-value">{{ formatCurrency(stats()?.totalAllocated) }}</span>
                <span class="kpi-sub"><mat-icon>account_balance_wallet</mat-icon> Active budgets</span>
              </div>
              <div class="kpi-card" [class]="utilizationCardClass()">
                <span class="kpi-label">Total Spent</span>
                <span class="kpi-value">{{ formatCurrency(stats()?.totalSpent) }}</span>
                <span class="kpi-sub">
                  <mat-icon>trending_up</mat-icon>
                  {{ stats()?.overallUtilization }}% utilization
                </span>
              </div>
              <div class="kpi-card">
                <span class="kpi-label">Unspent Balance</span>
                <span class="kpi-value">{{ formatCurrency(stats()?.balance) }}</span>
                <span class="kpi-sub"><mat-icon>account_balance</mat-icon> Allocation less spend</span>
              </div>
              <div class="kpi-card" [class]="alertCardClass()">
                <span class="kpi-label">Open Alerts</span>
                <span class="kpi-value">{{ stats()?.openAlerts ?? 0 }}</span>
                <span class="kpi-sub"><mat-icon>warning_amber</mat-icon> Require attention</span>
              </div>
              <div class="kpi-card">
                <span class="kpi-label">Active Budgets</span>
                <span class="kpi-value">{{ stats()?.totalBudgets ?? 0 }}</span>
                <span class="kpi-sub"><mat-icon>folder_open</mat-icon> {{ isAdmin() ? 'Across all departments' : 'In your department' }}</span>
              </div>
            </div>

            <!-- Charts Row -->
            <div class="charts-grid">
              <!-- Utilization Bar Chart -->
              <div class="chart-card">
                <div class="chart-title">
                  <mat-icon>bar_chart</mat-icon>
                  Department Budget vs. Spend
                </div>
                <div class="chart-wrapper">
                  <canvas baseChart
                    [data]="barChartData()"
                    [options]="barChartOptions"
                    type="bar"
                    *ngIf="barChartData().labels?.length">
                  </canvas>
                  <div class="empty-state" *ngIf="!barChartData().labels?.length">
                    <mat-icon>bar_chart</mat-icon>
                    <p>No active budget data available for this period</p>
                  </div>
                </div>
              </div>

              <!-- Alert Types Doughnut -->
              <div class="chart-card">
                <div class="chart-title">
                  <mat-icon>donut_large</mat-icon>
                  Alert Distribution
                </div>
                <div class="chart-wrapper">
                  <canvas baseChart
                    [data]="doughnutData()"
                    [options]="doughnutOptions"
                    type="doughnut"
                    *ngIf="doughnutData().datasets[0]?.data?.length">
                  </canvas>
                  <div class="empty-state" *ngIf="!doughnutData().datasets[0]?.data?.length">
                    <mat-icon>check_circle</mat-icon>
                    <h3>No alerts</h3>
                    <p>All budgets are within normal parameters</p>
                  </div>
                </div>
              </div>
            </div>

            <!-- Monthly Trend -->
            <div class="chart-card trend-chart-card" style="margin-bottom: 24px">
              <div class="chart-title">
                <mat-icon>show_chart</mat-icon>
                Monthly Expenditure Trend
              </div>
              <div class="chart-wrapper">
                <canvas baseChart
                  [data]="trendChartData()"
                  [options]="trendChartOptions"
                  type="line"
                  *ngIf="trendChartData().labels?.length">
                </canvas>
                <div class="empty-state" *ngIf="!trendChartData().labels?.length">
                  <mat-icon>show_chart</mat-icon><p>No expenditure data yet</p>
                </div>
              </div>
            </div>

            <!-- Budget Utilization Table -->
            <div class="card" *ngIf="budgets().length">
              <div class="card-header">
                <h3>Budget Utilization Summary</h3>
                 <a routerLink="/budgets" mat-raised-button color="primary" class="view-all-button">View All</a>
              </div>
              <div class="table-wrap" style="overflow-x:auto">
                <table style="width:100%;border-collapse:collapse">
                  <thead>
                    <tr style="background:#f8fafc">
                      <th class="th">Budget</th>
                      <th class="th">Department</th>
                      <th class="th">Financial Year</th>
                      <th class="th">Allocated</th>
                      <th class="th">Spent</th>
                      <th class="th" style="min-width:160px">Utilization</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr *ngFor="let b of budgets()" class="tr-row">
                      <td class="td">{{ b.title }}</td>
                      <td class="td">{{ getDeptName(b) }}</td>
                      <td class="td">{{ b.financialYear }}</td>
                      <td class="td amount">{{ formatCurrency(b.allocatedAmount) }}</td>
                      <td class="td amount">{{ formatCurrency(b.totalSpent) }}</td>
                      <td class="td">
                        <app-utilization-bar [pct]="b.utilizationPercentage"></app-utilization-bar>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </ng-container>
        </app-page-shell>
      </div>
    </div>
  `,
  styles: [`
    .year-filter { display:inline-flex;align-items:center;gap:8px;margin-right:12px;color:var(--text-secondary);font-size:13px; }
     .year-filter select { min-height:40px;padding:0 34px 0 12px;border:1px solid var(--border);border-radius:10px;background:var(--control-bg);color:var(--text-primary);font:inherit;box-shadow:0 1px 2px rgba(15,23,42,0.04); }
     .year-filter select option { background:var(--surface-raised);color:var(--text-primary); }
    .year-filter select:focus-visible { outline:2px solid var(--primary);outline-offset:2px; }
    .th { padding: 10px 14px; font-size:11px; font-weight:600; text-transform:uppercase; letter-spacing:0.5px; color:var(--text-secondary); text-align:left; border-bottom:1px solid var(--border); }
    .td { padding: 12px 14px; border-bottom:1px solid var(--border); font-size:13px; vertical-align:middle; }
     .tr-row:hover { background: var(--table-hover); }
    .tr-row:last-child td { border-bottom: none; }
    .amount { font-variant-numeric: tabular-nums; }
    .chart-wrapper { position: relative; height: 300px; width: 100%; }
    .trend-chart-card .chart-wrapper { height: 350px; }
  `]
})
export class DashboardComponent implements OnInit {
  loading = signal(true);
  stats = signal<any>(null);
  budgets = signal<any[]>([]);
  monthlyTrend = signal<any[]>([]);
  financialYears = signal<string[]>([]);
  selectedYear = '';
  isAdmin = () => this.auth.isAdmin();

  subtitle = () => {
    const role = this.auth.getUser()?.role;
    const name = this.auth.getUser()?.name;
    return role === 'Admin' ? `Platform-wide overview — Welcome, ${name}` : `Department view — Welcome, ${name}`;
  };

  utilizationCardClass = () => {
    const u = parseFloat(this.stats()?.overallUtilization || '0');
    return u < 40 ? 'kpi-card kpi-warning' : u > 100 ? 'kpi-card kpi-danger' : 'kpi-card kpi-success';
  };

  alertCardClass = () => (this.stats()?.openAlerts > 0) ? 'kpi-card kpi-warning' : 'kpi-card kpi-success';

  // Department budget versus spend
  barChartData = signal<ChartData<'bar'>>({ labels: [], datasets: [] });
  barChartOptions: ChartConfiguration['options'] = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { position: 'bottom' }, tooltip: { callbacks: { label: (ctx) => ` ${ctx.dataset.label}: ${this.formatCurrency(Number(ctx.raw))}` } } },
    scales: {
      y: { beginAtZero: true, ticks: { callback: (v) => this.formatCurrency(Number(v)) },
        grid: { color: '#f0f4f8' } },
      x: { grid: { display: false } }
    }
  };

  // Doughnut chart: alert types
  doughnutData = signal<ChartData<'doughnut'>>({ labels: [], datasets: [{ data: [] }] });
  doughnutOptions: ChartConfiguration['options'] = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { position: 'bottom' } }
  };

  // Trend line chart
  trendChartData = signal<ChartData<'line'>>({ labels: [], datasets: [] });
  trendChartOptions: ChartConfiguration['options'] = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      y: { beginAtZero: true, ticks: { callback: (v) => `₹${(+v/100000).toFixed(1)}L` }, grid: { color: '#f0f4f8' } },
      x: { grid: { display: false } }
    },
    elements: { line: { tension: 0.3 } }
  };

  constructor(private auth: AuthService, private api: ApiService, private snack: MatSnackBar, private theme: ThemeService) {
    effect(() => {
      this.theme.isDark();
      this.updateChartTheme();
    });
  }

  ngOnInit() { this.loadData(); }

  loadData() {
    this.loading.set(true);
    const params = this.selectedYear ? { financialYear: this.selectedYear } : {};

    forkJoin({
      report: this.api.getDashboardReport(params),
      alerts: this.api.getAlertSummary(params),
    }).subscribe({
      next: ({ report, alerts }) => {
        const data = report.data || {};
        const summary = data.grandTotal || {};
        const totalAllocated = summary.totalAllocated || 0;
        const totalSpent = summary.totalSpent || 0;
        const departmentSummaries = data.departmentSummaries || [];
        const byType = alerts.data?.byType || [];

        this.financialYears.set(data.financialYears || []);
        this.budgets.set((data.budgets || []).slice(0, 10));
        this.stats.set({
          totalAllocated,
          totalSpent,
          balance: summary.balance ?? totalAllocated - totalSpent,
          overallUtilization: totalAllocated > 0 ? ((totalSpent / totalAllocated) * 100).toFixed(1) : '0.0',
          openAlerts: alerts.data?.openCount ?? 0,
          totalBudgets: (data.budgets || []).length,
        });
         const chartColors = this.chartPalette();
         this.barChartData.set({
           labels: departmentSummaries.map((department: any) => department.deptName),
           datasets: [
             { data: departmentSummaries.map((department: any) => department.totalAllocated), backgroundColor: chartColors.allocated, borderRadius: 6, label: 'Allocated' },
             { data: departmentSummaries.map((department: any) => department.totalSpent), backgroundColor: chartColors.spent, borderRadius: 6, label: 'Spent' },
           ],
         });
         this.doughnutData.set({
           labels: byType.map((alert: any) => alert._id),
           datasets: [{ data: byType.map((alert: any) => alert.count), backgroundColor: chartColors.alerts }],
         });

        const trend = data.monthlyTrend || [];
        const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
        this.trendChartData.set({
          labels: trend.map((item: any) => `${months[item._id.month - 1]} ${item._id.year}`),
          datasets: [{
           data: trend.map((item: any) => item.totalSpent),
             borderColor: chartColors.line, backgroundColor: chartColors.lineFill,
             fill: true, pointBackgroundColor: chartColors.line, label: 'Monthly Spend',
           }],
         });
         this.updateChartTheme();
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.snack.open('Dashboard data could not be loaded. Please try again.', 'Close', { duration: 4000 });
      },
    });
  }

  getDeptName(b: any): string {
    return b.departmentId?.name || b.departmentId?.code || 'Unknown';
  }

  formatCurrency(v: number | undefined): string {
    if (v == null) return '₹0';
    if (v >= 10000000) return `₹${(v / 10000000).toFixed(1)}Cr`;
    if (v >= 100000) return `₹${(v / 100000).toFixed(1)}L`;
    return `₹${v.toLocaleString('en-IN')}`;
  }

  private chartPalette() {
    return this.theme.isDark()
      ? {
          text: '#b9c5d4',
          grid: '#344154',
          allocated: '#7399c2',
          spent: '#62c188',
          alerts: ['#e4b55e', '#e16b60', '#64b6e2'],
          line: '#9fc5ed',
          lineFill: 'rgba(143,185,229,0.16)',
        }
      : {
          text: '#5a6475',
          grid: '#f0f4f8',
          allocated: '#d9e5f4',
          spent: '#2E8B57',
          alerts: ['#E0A93A', '#C0392B', '#2980b9'],
          line: '#1F3A5F',
          lineFill: 'rgba(31,58,95,0.08)',
        };
  }

  private updateChartTheme(): void {
    const colors = this.chartPalette();
    const barOptions: any = this.barChartOptions || {};
    const trendOptions: any = this.trendChartOptions || {};
    const doughnutOptions: any = this.doughnutOptions || {};

    this.barChartOptions = {
      ...barOptions,
      plugins: {
        ...barOptions.plugins,
        legend: {
          ...barOptions.plugins?.legend,
          labels: { ...barOptions.plugins?.legend?.labels, color: colors.text },
        },
      },
      scales: {
        ...barOptions.scales,
        y: {
          ...barOptions.scales?.y,
          ticks: { ...barOptions.scales?.y?.ticks, color: colors.text },
          grid: { ...barOptions.scales?.y?.grid, color: colors.grid },
        },
        x: {
          ...barOptions.scales?.x,
          ticks: { ...barOptions.scales?.x?.ticks, color: colors.text },
          grid: { ...barOptions.scales?.x?.grid, color: colors.grid },
        },
      },
    };

    this.trendChartOptions = {
      ...trendOptions,
      plugins: {
        ...trendOptions.plugins,
        legend: {
          ...trendOptions.plugins?.legend,
          labels: { ...trendOptions.plugins?.legend?.labels, color: colors.text },
        },
      },
      scales: {
        ...trendOptions.scales,
        y: {
          ...trendOptions.scales?.y,
          ticks: { ...trendOptions.scales?.y?.ticks, color: colors.text },
          grid: { ...trendOptions.scales?.y?.grid, color: colors.grid },
        },
        x: {
          ...trendOptions.scales?.x,
          ticks: { ...trendOptions.scales?.x?.ticks, color: colors.text },
          grid: { ...trendOptions.scales?.x?.grid, color: colors.grid },
        },
      },
    };

    this.doughnutOptions = {
      ...doughnutOptions,
      plugins: {
        ...doughnutOptions.plugins,
        legend: {
          ...doughnutOptions.plugins?.legend,
          labels: { ...doughnutOptions.plugins?.legend?.labels, color: colors.text },
        },
      },
    };

    const barData = untracked(() => this.barChartData());
    if (barData.datasets.length) {
      this.barChartData.set({
        ...barData,
        datasets: barData.datasets.map((dataset, index) => ({
          ...dataset,
          backgroundColor: index === 0 ? colors.allocated : colors.spent,
        })),
      });
    }

    const doughnutData = untracked(() => this.doughnutData());
    if (doughnutData.datasets.length) {
      this.doughnutData.set({
        ...doughnutData,
        datasets: doughnutData.datasets.map(dataset => ({ ...dataset, backgroundColor: colors.alerts })),
      });
    }

    const trendData = untracked(() => this.trendChartData());
    if (trendData.datasets.length) {
      this.trendChartData.set({
        ...trendData,
        datasets: trendData.datasets.map(dataset => ({
          ...dataset,
          borderColor: colors.line,
          backgroundColor: colors.lineFill,
          pointBackgroundColor: colors.line,
        })),
      });
    }
  }
}
