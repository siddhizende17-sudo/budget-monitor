import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Budget, Expenditure, Alert, AuditLog, ThresholdConfig, Department, User, ApiResponse, DashboardStats } from './models';
import { API_BASE_URL } from './api.config';

@Injectable({ providedIn: 'root' })
export class ApiService {
  constructor(private http: HttpClient) {}

  // ── Auth ──────────────────────────────────────────────
  getMe(): Observable<any> { return this.http.get(`${API_BASE_URL}/auth/me`); }
  changePassword(body: any): Observable<any> { return this.http.post(`${API_BASE_URL}/auth/change-password`, body); }

  // ── Budgets ──────────────────────────────────────────
  getBudgets(params?: any): Observable<any> { return this.http.get(`${API_BASE_URL}/budgets`, { params: new HttpParams({ fromObject: params || {} }) }); }
  getBudget(id: string): Observable<any> { return this.http.get(`${API_BASE_URL}/budgets/${id}`); }
  getBudgetStats(): Observable<any> { return this.http.get(`${API_BASE_URL}/budgets/stats`); }
  createBudget(data: Partial<Budget>): Observable<any> { return this.http.post(`${API_BASE_URL}/budgets`, data); }
  updateBudget(id: string, data: Partial<Budget>): Observable<any> { return this.http.put(`${API_BASE_URL}/budgets/${id}`, data); }
  deleteBudget(id: string): Observable<any> { return this.http.delete(`${API_BASE_URL}/budgets/${id}`); }

  // ── Expenditures ──────────────────────────────────────
  getExpenditures(params?: any): Observable<any> { return this.http.get(`${API_BASE_URL}/expenditures`, { params: new HttpParams({ fromObject: params || {} }) }); }
  getExpenditure(id: string): Observable<any> { return this.http.get(`${API_BASE_URL}/expenditures/${id}`); }
  downloadExpenditureDocument(id: string): Observable<Blob> {
    return this.http.get(`${API_BASE_URL}/expenditures/${id}/document`, { responseType: 'blob' });
  }
  getCategoryBreakdown(params?: any): Observable<any> { return this.http.get(`${API_BASE_URL}/expenditures/breakdown`, { params: new HttpParams({ fromObject: params || {} }) }); }
  createExpenditure(data: FormData): Observable<any> { return this.http.post(`${API_BASE_URL}/expenditures`, data); }
  updateExpenditure(id: string, data: FormData): Observable<any> { return this.http.put(`${API_BASE_URL}/expenditures/${id}`, data); }
  deleteExpenditure(id: string): Observable<any> { return this.http.delete(`${API_BASE_URL}/expenditures/${id}`); }

  // ── Alerts ────────────────────────────────────────────
  getAlerts(params?: any): Observable<any> { return this.http.get(`${API_BASE_URL}/alerts`, { params: new HttpParams({ fromObject: params || {} }) }); }
  getAlertSummary(params?: any): Observable<any> { return this.http.get(`${API_BASE_URL}/alerts/summary`, { params: new HttpParams({ fromObject: params || {} }) }); }
  acknowledgeAlert(id: string): Observable<any> { return this.http.patch(`${API_BASE_URL}/alerts/${id}/acknowledge`, {}); }
  resolveAlert(id: string, notes: string): Observable<any> { return this.http.patch(`${API_BASE_URL}/alerts/${id}/resolve`, { notes }); }

  // ── Reports ───────────────────────────────────────────
  getReportCSVUrl(params?: any): string {
    const p = new HttpParams({ fromObject: params || {} });
    return `${API_BASE_URL}/reports/csv?${p.toString()}`;
  }
  getReportPDFUrl(params?: any): string {
    const p = new HttpParams({ fromObject: params || {} });
    return `${API_BASE_URL}/reports/pdf?${p.toString()}`;
  }
  getDashboardReport(params?: any): Observable<any> { return this.http.get(`${API_BASE_URL}/reports/dashboard`, { params: new HttpParams({ fromObject: params || {} }) }); }

  // ── Admin ─────────────────────────────────────────────
  getPlatformStats(): Observable<any> { return this.http.get(`${API_BASE_URL}/admin/stats`); }
  getUsers(params?: any): Observable<any> { return this.http.get(`${API_BASE_URL}/admin/users`, { params: new HttpParams({ fromObject: params || {} }) }); }
  createUser(data: any): Observable<any> { return this.http.post(`${API_BASE_URL}/admin/users`, data); }
  updateUser(id: string, data: any): Observable<any> { return this.http.put(`${API_BASE_URL}/admin/users/${id}`, data); }
  deleteUser(id: string): Observable<any> { return this.http.delete(`${API_BASE_URL}/admin/users/${id}`); }
  getDepartments(): Observable<any> { return this.http.get(`${API_BASE_URL}/admin/departments`); }
  createDepartment(data: any): Observable<any> { return this.http.post(`${API_BASE_URL}/admin/departments`, data); }
  updateDepartment(id: string, data: any): Observable<any> { return this.http.put(`${API_BASE_URL}/admin/departments/${id}`, data); }
  getThresholds(): Observable<any> { return this.http.get(`${API_BASE_URL}/admin/thresholds`); }
  updateThresholds(data: any): Observable<any> { return this.http.put(`${API_BASE_URL}/admin/thresholds`, data); }
  getAuditLogs(params?: any): Observable<any> { return this.http.get(`${API_BASE_URL}/admin/audit-logs`, { params: new HttpParams({ fromObject: params || {} }) }); }
  triggerSweep(): Observable<any> { return this.http.post(`${API_BASE_URL}/admin/sweep`, {}); }
}
