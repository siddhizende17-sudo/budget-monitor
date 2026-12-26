// Core type definitions for the Budget Monitor application

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'Admin' | 'Finance Officer' | 'Department Head';
  department?: Department;
}

export interface Department {
  _id: string;
  name: string;
  code: string;
  description?: string;
  headUserId?: string;
  isActive: boolean;
}

export interface Budget {
  _id: string;
  title: string;
  financialYear: string;
  quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4' | 'Annual';
  departmentId: Department | string;
  allocatedAmount: number;
  allocationDate: string;
  periodStartDate: string;
  periodEndDate: string;
  status: 'Active' | 'Closed' | 'Suspended';
  description?: string;
  createdBy: User | string;
  totalSpent: number;
  utilizationPercentage: number;
  lastCalculatedAt?: string;
  createdAt: string;
}

export interface Expenditure {
  _id: string;
  budgetId: Budget | string;
  departmentId: Department | string;
  transactionDate: string;
  amountSpent: number;
  expenseCategory: string;
  description: string;
  vendorName?: string;
  invoiceNumber?: string;
  supportingDocumentRef?: string;
  supportingDocumentName?: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  recordedBy: User | string;
  notes?: string;
  createdAt: string;
}

export interface Alert {
  _id: string;
  departmentId: Department | string;
  budgetId: Budget | string;
  alertType: 'Under-utilization' | 'Overspending' | 'Spending Spike';
  severityLevel: 'Low' | 'Medium' | 'High' | 'Critical';
  message: string;
  details?: {
    utilizationPercentage?: number;
    allocatedAmount?: number;
    totalSpent?: number;
    elapsedPeriodPercentage?: number;
    thresholdBreached?: string;
    transactionId?: string;
  };
  status: 'Open' | 'Acknowledged' | 'Resolved';
  acknowledgedBy?: User;
  acknowledgedAt?: string;
  resolvedAt?: string;
  resolutionNotes?: string;
  createdAt: string;
}

export interface AuditLog {
  _id: string;
  action: string;
  entity: string;
  entityId: string;
  performedBy: User;
  performedByName: string;
  performedByRole: string;
  departmentId?: string;
  before?: any;
  after?: any;
  description?: string;
  createdAt: string;
}

export interface ThresholdConfig {
  _id: string;
  name: string;
  underUtilizationThreshold: number;
  periodElapsedThreshold: number;
  overspendingThreshold: number;
  spikeMultiplier: number;
  spikeLookbackDays: number;
  isActive: boolean;
  updatedAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
  code?: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: {
    [key: string]: T[] | number;
    total: number;
    page: number;
    pages: number;
  };
}

export interface AuthState {
  token: string;
  user: User;
}

export interface DashboardStats {
  totalAllocated: number;
  totalSpent: number;
  overallUtilization: string;
  totalBudgets: number;
  totalUsers: number;
  openAlerts: number;
  alertsByType: { _id: string; count: number }[];
}
