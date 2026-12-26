import { Routes } from '@angular/router';
import { authGuard, adminGuard, guestGuard } from './core/guards';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./auth/login/login.component').then(m => m.LoginComponent),
  },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () => import('./dashboard/dashboard.component').then(m => m.DashboardComponent),
  },
  {
    path: 'budgets',
    canActivate: [authGuard],
    children: [
      { path: '', loadComponent: () => import('./budgets/budget-list/budget-list.component').then(m => m.BudgetListComponent) },
      { path: 'new', loadComponent: () => import('./budgets/budget-form/budget-form.component').then(m => m.BudgetFormComponent) },
      { path: ':id/edit', loadComponent: () => import('./budgets/budget-form/budget-form.component').then(m => m.BudgetFormComponent) },
      { path: ':id', loadComponent: () => import('./budgets/budget-detail/budget-detail.component').then(m => m.BudgetDetailComponent) },
    ],
  },
  {
    path: 'expenditures',
    canActivate: [authGuard],
    children: [
      { path: '', loadComponent: () => import('./expenditures/expenditure-list/expenditure-list.component').then(m => m.ExpenditureListComponent) },
      { path: 'new', loadComponent: () => import('./expenditures/expenditure-form/expenditure-form.component').then(m => m.ExpenditureFormComponent) },
      { path: ':id/edit', loadComponent: () => import('./expenditures/expenditure-form/expenditure-form.component').then(m => m.ExpenditureFormComponent) },
    ],
  },
  {
    path: 'alerts',
    canActivate: [authGuard],
    loadComponent: () => import('./alerts/alert-list/alert-list.component').then(m => m.AlertListComponent),
  },
  {
    path: 'reports',
    canActivate: [authGuard],
    loadComponent: () => import('./reports/reports.component').then(m => m.ReportsComponent),
  },
  {
    path: 'admin',
    canActivate: [authGuard, adminGuard],
    children: [
      { path: '', redirectTo: 'overview', pathMatch: 'full' },
      { path: 'overview', loadComponent: () => import('./admin/admin-overview/admin-overview.component').then(m => m.AdminOverviewComponent) },
      { path: 'users', loadComponent: () => import('./admin/user-management/user-management.component').then(m => m.UserManagementComponent) },
      { path: 'departments', loadComponent: () => import('./admin/department-management/department-management.component').then(m => m.DepartmentManagementComponent) },
      { path: 'thresholds', loadComponent: () => import('./admin/threshold-config/threshold-config.component').then(m => m.ThresholdConfigComponent) },
      { path: 'audit-logs', loadComponent: () => import('./admin/audit-log/audit-log.component').then(m => m.AuditLogComponent) },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
