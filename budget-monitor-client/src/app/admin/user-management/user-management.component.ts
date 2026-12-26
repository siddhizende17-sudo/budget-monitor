import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';
import { SidebarComponent } from '../../shared/sidebar/sidebar.component';
import { PageShellComponent } from '../../shared/page-shell/page-shell.component';
import { ApiService } from '../../core/api.service';

@Component({
  selector: 'app-user-management',
  standalone: true,
  imports: [
    CommonModule, RouterModule, ReactiveFormsModule,
    MatTableModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatSnackBarModule, MatProgressSpinnerModule, MatSlideToggleModule, MatTooltipModule,
    SidebarComponent, PageShellComponent
  ],
  template: `
    <div class="app-shell">
      <app-sidebar></app-sidebar>
      <div class="main-content">
        <app-page-shell title="User Management" subtitle="Manage platform user accounts and roles" icon="manage_accounts">
          <div actions>
            <button mat-raised-button color="primary" (click)="showForm.set(!showForm())">
              <mat-icon>{{ showForm() ? 'close' : 'person_add' }}</mat-icon>
              {{ showForm() ? 'Cancel' : 'New User' }}
            </button>
          </div>

          <!-- Create Form -->
          <div class="card" style="margin-bottom:20px;max-width:700px" *ngIf="showForm()">
            <h3 style="margin-bottom:16px">Create New User</h3>
            <form [formGroup]="form" (ngSubmit)="createUser()">
              <div class="form-grid">
                <mat-form-field appearance="outline">
                  <mat-label>Full Name</mat-label>
                  <input matInput formControlName="name">
                  <mat-error>Name is required</mat-error>
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>Email</mat-label>
                  <input matInput type="email" formControlName="email">
                  <mat-error>Valid email required</mat-error>
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>Password</mat-label>
                  <input matInput type="password" formControlName="password">
                  <mat-hint>Min. 8 characters</mat-hint>
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>Role</mat-label>
                  <mat-select formControlName="role" (selectionChange)="onRoleChange($event.value)">
                    <mat-option value="Admin">Admin</mat-option>
                    <mat-option value="Finance Officer">Finance Officer</mat-option>
                    <mat-option value="Department Head">Department Head</mat-option>
                  </mat-select>
                </mat-form-field>
                <mat-form-field appearance="outline" *ngIf="form.get('role')?.value !== 'Admin'">
                  <mat-label>Department</mat-label>
                  <mat-select formControlName="departmentId">
                    <mat-option *ngFor="let d of departments()" [value]="d._id">{{ d.name }}</mat-option>
                  </mat-select>
                </mat-form-field>
              </div>
              <div class="form-actions">
                <button mat-raised-button type="submit" color="primary" [disabled]="form.invalid || saving()">
                  <mat-spinner *ngIf="saving()" diameter="18"></mat-spinner>
                  {{ saving() ? 'Creating...' : 'Create User' }}
                </button>
              </div>
            </form>
          </div>

          <div class="loading-overlay" *ngIf="loading()"><mat-spinner diameter="40"></mat-spinner></div>

          <div class="table-wrap" *ngIf="!loading()">
            <table mat-table [dataSource]="users()" style="width:100%">
              <ng-container matColumnDef="name">
                <th mat-header-cell *matHeaderCellDef>Name</th>
                <td mat-cell *matCellDef="let u"><div style="font-weight:500">{{ u.name }}</div><div style="font-size:11px;color:var(--text-muted)">{{ u.email }}</div></td>
              </ng-container>
              <ng-container matColumnDef="role">
                <th mat-header-cell *matHeaderCellDef>Role</th>
                <td mat-cell *matCellDef="let u"><span class="badge badge-open">{{ u.role }}</span></td>
              </ng-container>
              <ng-container matColumnDef="department">
                <th mat-header-cell *matHeaderCellDef>Department</th>
                <td mat-cell *matCellDef="let u">{{ u.departmentId?.name || '—' }}</td>
              </ng-container>
              <ng-container matColumnDef="status">
                <th mat-header-cell *matHeaderCellDef>Active</th>
                <td mat-cell *matCellDef="let u">
                  <span class="badge" [class]="u.isActive ? 'badge-success' : 'badge-acknowledged'">{{ u.isActive ? 'Active' : 'Inactive' }}</span>
                </td>
              </ng-container>
              <ng-container matColumnDef="lastLogin">
                <th mat-header-cell *matHeaderCellDef>Last Login</th>
                <td mat-cell *matCellDef="let u" style="font-size:12px">{{ u.lastLogin ? (u.lastLogin | date:'dd MMM yyyy') : 'Never' }}</td>
              </ng-container>
              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef></th>
                <td mat-cell *matCellDef="let u">
                  <button mat-icon-button matTooltip="Toggle Active" (click)="toggleActive(u)">
                    <mat-icon [style.color]="u.isActive ? 'var(--error)' : 'var(--success)'">{{ u.isActive ? 'person_off' : 'person' }}</mat-icon>
                  </button>
                </td>
              </ng-container>
              <tr mat-header-row *matHeaderRowDef="columns"></tr>
              <tr mat-row *matRowDef="let r; columns: columns"></tr>
            </table>
          </div>
        </app-page-shell>
      </div>
    </div>
  `
})
export class UserManagementComponent implements OnInit {
  columns = ['name', 'role', 'department', 'status', 'lastLogin', 'actions'];
  users = signal<any[]>([]);
  departments = signal<any[]>([]);
  loading = signal(true);
  saving = signal(false);
  showForm = signal(false);
  form!: FormGroup;

  constructor(private api: ApiService, private fb: FormBuilder, private snack: MatSnackBar) {}

  ngOnInit() {
    this.form = this.fb.group({
      name: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      role: ['Finance Officer', Validators.required],
      departmentId: [''],
    });
    this.loadData();
  }

  loadData() {
    this.loading.set(true);
    this.api.getUsers({ limit: 100 }).subscribe({
      next: (res) => { this.users.set(res.data?.users || []); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
    this.api.getDepartments().subscribe(res => this.departments.set(res.data?.departments || []));
  }

  onRoleChange(role: string) {
    if (role === 'Admin') this.form.get('departmentId')?.clearValidators();
    else this.form.get('departmentId')?.setValidators(Validators.required);
    this.form.get('departmentId')?.updateValueAndValidity();
  }

  createUser() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    this.api.createUser(this.form.value).subscribe({
      next: () => {
        this.saving.set(false); this.showForm.set(false); this.form.reset({ role: 'Finance Officer' });
        this.snack.open('User created!', 'Close', { duration: 3000, panelClass: 'snack-success' });
        this.loadData();
      },
      error: (e) => { this.saving.set(false); this.snack.open(e.error?.message || 'Failed', 'Close', { duration: 4000, panelClass: 'snack-error' }); }
    });
  }

  toggleActive(u: any) {
    this.api.updateUser(u._id, { isActive: !u.isActive }).subscribe({
      next: () => { this.snack.open(`User ${u.isActive ? 'deactivated' : 'activated'}`, 'Close', { duration: 3000 }); this.loadData(); },
      error: (e) => this.snack.open(e.error?.message || 'Failed', 'Close', { duration: 3000 })
    });
  }
}
