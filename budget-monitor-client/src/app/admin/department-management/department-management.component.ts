import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatOptionModule } from '@angular/material/core';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { SidebarComponent } from '../../shared/sidebar/sidebar.component';
import { PageShellComponent } from '../../shared/page-shell/page-shell.component';
import { ApiService } from '../../core/api.service';

@Component({
  selector: 'app-department-management',
  standalone: true,
  imports: [
    CommonModule, RouterModule, ReactiveFormsModule,
    MatTableModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatOptionModule, MatSelectModule,
    MatSnackBarModule, MatProgressSpinnerModule, MatTooltipModule, MatSlideToggleModule,
    SidebarComponent, PageShellComponent
  ],
  template: `
    <div class="app-shell">
      <app-sidebar></app-sidebar>
      <div class="main-content">
        <app-page-shell title="Department Management" subtitle="Manage organizational departments and heads" icon="domain">
          <div actions>
            <button mat-raised-button color="primary" (click)="showForm.set(!showForm())">
              <mat-icon>{{ showForm() ? 'close' : 'add' }}</mat-icon>
              {{ showForm() ? 'Cancel' : 'New Department' }}
            </button>
          </div>

          <!-- Create/Edit Form -->
          <div class="card" style="margin-bottom:20px;max-width:700px" *ngIf="showForm()">
            <h3 style="margin-bottom:16px">{{ editingDept() ? 'Edit Department' : 'Create New Department' }}</h3>
            <form [formGroup]="form" (ngSubmit)="saveDept()">
              <div class="form-grid">
                <mat-form-field appearance="outline">
                  <mat-label>Department Name</mat-label>
                  <input matInput formControlName="name" placeholder="e.g., Ministry of Health">
                  <mat-error>Name is required</mat-error>
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>Code</mat-label>
                  <input matInput formControlName="code" placeholder="MOH" maxlength="10">
                  <mat-hint>Short uppercase code (e.g., MOH, MOF)</mat-hint>
                  <mat-error>Code is required</mat-error>
                </mat-form-field>
                <mat-form-field appearance="outline" class="form-full">
                  <mat-label>Description (optional)</mat-label>
                  <textarea matInput formControlName="description" rows="2" placeholder="Department description..."></textarea>
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>Department Head</mat-label>
                  <mat-select formControlName="headUserId">
                    <mat-option value="">None</mat-option>
                    <mat-option *ngFor="let u of availableHeads()" [value]="u._id">{{ u.name }} ({{ u.email }})</mat-option>
                  </mat-select>
                </mat-form-field>
                <mat-form-field appearance="outline" class="form-full">
                  <mat-slide-toggle formControlName="isActive" color="primary">Active</mat-slide-toggle>
                </mat-form-field>
              </div>
              <div class="form-actions">
                <button mat-button type="button" (click)="cancelForm()">Cancel</button>
                <button mat-raised-button type="submit" color="primary" [disabled]="form.invalid || saving()">
                  <mat-spinner *ngIf="saving()" diameter="18"></mat-spinner>
                  {{ saving() ? 'Saving...' : (editingDept() ? 'Update Department' : 'Create Department') }}
                </button>
              </div>
            </form>
          </div>

          <div class="loading-overlay" *ngIf="loading()"><mat-spinner diameter="40"></mat-spinner></div>

          <div class="table-wrap" *ngIf="!loading()">
            <table mat-table [dataSource]="departments()" style="width:100%">
              <ng-container matColumnDef="name">
                <th mat-header-cell *matHeaderCellDef>Name</th>
                <td mat-cell *matCellDef="let d"><div style="font-weight:500">{{ d.name }}</div><div style="font-size:11px;color:var(--text-muted)">{{ d.code }}</div></td>
              </ng-container>
              <ng-container matColumnDef="description">
                <th mat-header-cell *matHeaderCellDef>Description</th>
                <td mat-cell *matCellDef="let d" style="max-width:250px">{{ d.description || '—' }}</td>
              </ng-container>
              <ng-container matColumnDef="head">
                <th mat-header-cell *matHeaderCellDef>Head</th>
                <td mat-cell *matCellDef="let d">{{ d.headUserId?.name || '—' }} {{ d.headUserId?.email ? '· ' + d.headUserId.email : '' }}</td>
              </ng-container>
              <ng-container matColumnDef="status">
                <th mat-header-cell *matHeaderCellDef>Status</th>
                <td mat-cell *matCellDef="let d">
                  <span class="badge" [class]="d.isActive ? 'badge-success' : 'badge-acknowledged'">{{ d.isActive ? 'Active' : 'Inactive' }}</span>
                </td>
              </ng-container>
              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef></th>
                <td mat-cell *matCellDef="let d">
                  <div style="display:flex;gap:4px">
                    <button mat-icon-button matTooltip="Edit" (click)="editDept(d)"><mat-icon>edit</mat-icon></button>
                    <button mat-icon-button matTooltip="Toggle Active" (click)="toggleActive(d)" [style.color]="d.isActive ? 'var(--error)' : 'var(--success)'">
                      <mat-icon>{{ d.isActive ? 'block' : 'check_circle' }}</mat-icon>
                    </button>
                  </div>
                </td>
              </ng-container>

              <tr mat-header-row *matHeaderRowDef="columns"></tr>
              <tr mat-row *matRowDef="let r; columns: columns"></tr>
              <tr class="mat-mdc-row" *matNoDataRow>
                <td [attr.colspan]="columns.length">
                  <div class="empty-state"><mat-icon>domain</mat-icon><h3>No departments found</h3><p>Create a department to get started</p></div>
                </td>
              </tr>
            </table>
          </div>
        </app-page-shell>
      </div>
    </div>
  `,
  styles: [`
    .form-full { grid-column: 1 / -1; }
    .form-grid > mat-form-field:last-child { margin-bottom: 0; }
  `]
})
export class DepartmentManagementComponent implements OnInit {
  columns = ['name', 'description', 'head', 'status', 'actions'];
  departments = signal<any[]>([]);
  users = signal<any[]>([]);
  loading = signal(true);
  saving = signal(false);
  showForm = signal(false);
  editingDept = signal<any>(null);
  form!: FormGroup;

  constructor(private api: ApiService, private fb: FormBuilder, private snack: MatSnackBar) {}

  ngOnInit() {
    this.form = this.fb.group({
      name: ['', Validators.required],
      code: ['', [Validators.required, Validators.pattern(/^[A-Z]{2,10}$/)]],
      description: [''],
      headUserId: [''],
      isActive: [true],
    });
    this.loadData();
  }

  loadData() {
    this.loading.set(true);
    this.api.getDepartments().subscribe({
      next: (res) => { this.departments.set(res.data?.departments || []); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
    this.api.getUsers({ role: 'Department Head', limit: 100 }).subscribe(res => this.users.set(res.data?.users || []));
  }

  availableHeads = () => this.users();

  saveDept() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    const data = this.form.value;
    const call = this.editingDept() ? this.api.updateDepartment(this.editingDept()._id, data) : this.api.createDepartment(data);
    call.subscribe({
      next: () => {
        this.saving.set(false);
        this.snack.open(`Department ${this.editingDept() ? 'updated' : 'created'}!`, 'Close', { duration: 3000, panelClass: 'snack-success' });
        this.cancelForm();
        this.loadData();
      },
      error: (e) => { this.saving.set(false); this.snack.open(e.error?.message || 'Failed', 'Close', { duration: 4000, panelClass: 'snack-error' }); }
    });
  }

  editDept(d: any) {
    this.editingDept.set(d);
    this.form.patchValue({
      name: d.name,
      code: d.code,
      description: d.description || '',
      headUserId: d.headUserId?._id || '',
      isActive: d.isActive,
    });
    this.showForm.set(true);
  }

  cancelForm() {
    this.showForm.set(false);
    this.editingDept.set(null);
    this.form.reset({ isActive: true });
  }

  toggleActive(d: any) {
    this.api.updateDepartment(d._id, { isActive: !d.isActive }).subscribe({
      next: () => { this.snack.open(`Department ${d.isActive ? 'deactivated' : 'activated'}`, 'Close', { duration: 3000 }); this.loadData(); },
      error: (e) => this.snack.open(e.error?.message || 'Failed', 'Close', { duration: 3000 })
    });
  }
}