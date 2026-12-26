import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute, RouterModule } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { SidebarComponent } from '../../shared/sidebar/sidebar.component';
import { PageShellComponent } from '../../shared/page-shell/page-shell.component';
import { ApiService } from '../../core/api.service';

@Component({
  selector: 'app-budget-form',
  standalone: true,
  imports: [
    CommonModule, RouterModule, ReactiveFormsModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatButtonModule, MatIconModule, MatDatepickerModule,
    MatNativeDateModule, MatSnackBarModule, MatProgressSpinnerModule,
    SidebarComponent, PageShellComponent
  ],
  template: `
    <div class="app-shell">
      <app-sidebar></app-sidebar>
      <div class="main-content">
        <app-page-shell [title]="isEdit ? 'Edit Budget' : 'New Budget'" [subtitle]="isEdit ? 'Update budget details' : 'Create a new budget allocation'" icon="account_balance_wallet">
          <div actions>
            <button mat-button routerLink="/budgets"><mat-icon>arrow_back</mat-icon> Back</button>
          </div>

          <div class="card" style="max-width:800px">
            <form [formGroup]="form" (ngSubmit)="onSubmit()">
              <div class="form-grid">
                <mat-form-field appearance="outline" class="form-full">
                  <mat-label>Budget Title</mat-label>
                  <input matInput formControlName="title" placeholder="e.g., National Health Mission 2024-25">
                  <mat-error *ngIf="form.get('title')?.hasError('required')">Title is required</mat-error>
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>Department</mat-label>
                  <mat-select formControlName="departmentId">
                    <mat-option *ngFor="let d of departments()" [value]="d._id">{{ d.name }}</mat-option>
                  </mat-select>
                  <mat-error>Department is required</mat-error>
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>Financial Year</mat-label>
                  <input matInput formControlName="financialYear" placeholder="2024-25">
                  <mat-hint>Format: YYYY-YY</mat-hint>
                  <mat-error>Required — format YYYY-YY</mat-error>
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>Period</mat-label>
                  <mat-select formControlName="quarter">
                    <mat-option value="Annual">Annual</mat-option>
                    <mat-option value="Q1">Q1 (Apr–Jun)</mat-option>
                    <mat-option value="Q2">Q2 (Jul–Sep)</mat-option>
                    <mat-option value="Q3">Q3 (Oct–Dec)</mat-option>
                    <mat-option value="Q4">Q4 (Jan–Mar)</mat-option>
                  </mat-select>
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>Allocated Amount (₹)</mat-label>
                  <mat-icon matPrefix>currency_rupee</mat-icon>
                  <input matInput type="number" formControlName="allocatedAmount" min="1">
                  <mat-error>Must be greater than 0</mat-error>
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>Allocation Date</mat-label>
                  <input matInput [matDatepicker]="dp1" formControlName="allocationDate">
                  <mat-datepicker-toggle matIconSuffix [for]="dp1"></mat-datepicker-toggle>
                  <mat-datepicker #dp1></mat-datepicker>
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>Period Start Date</mat-label>
                  <input matInput [matDatepicker]="dp2" formControlName="periodStartDate">
                  <mat-datepicker-toggle matIconSuffix [for]="dp2"></mat-datepicker-toggle>
                  <mat-datepicker #dp2></mat-datepicker>
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>Period End Date</mat-label>
                  <input matInput [matDatepicker]="dp3" formControlName="periodEndDate">
                  <mat-datepicker-toggle matIconSuffix [for]="dp3"></mat-datepicker-toggle>
                  <mat-datepicker #dp3></mat-datepicker>
                </mat-form-field>

                <mat-form-field appearance="outline" class="form-full">
                  <mat-label>Description (optional)</mat-label>
                  <textarea matInput formControlName="description" rows="3" placeholder="Brief description of this budget allocation..."></textarea>
                </mat-form-field>
              </div>

              <div class="form-actions">
                <button mat-button type="button" routerLink="/budgets">Cancel</button>
                <button mat-raised-button type="submit" color="primary" [disabled]="form.invalid || saving()">
                  <mat-spinner *ngIf="saving()" diameter="18" style="margin-right:8px"></mat-spinner>
                  {{ saving() ? 'Saving...' : (isEdit ? 'Update Budget' : 'Create Budget') }}
                </button>
              </div>
            </form>
          </div>
        </app-page-shell>
      </div>
    </div>
  `
})
export class BudgetFormComponent implements OnInit {
  form!: FormGroup;
  isEdit = false;
  budgetId = '';
  saving = signal(false);
  departments = signal<any[]>([]);

  constructor(
    private fb: FormBuilder, private api: ApiService,
    private router: Router, private route: ActivatedRoute, private snack: MatSnackBar
  ) {}

  ngOnInit() {
    this.budgetId = this.route.snapshot.params['id'];
    this.isEdit = !!this.budgetId;

    this.form = this.fb.group({
      title: ['', [Validators.required, Validators.minLength(5)]],
      departmentId: ['', Validators.required],
      financialYear: ['2024-25', [Validators.required, Validators.pattern(/^\d{4}-\d{2}$/)]],
      quarter: ['Annual'],
      allocatedAmount: ['', [Validators.required, Validators.min(1)]],
      allocationDate: ['', Validators.required],
      periodStartDate: ['', Validators.required],
      periodEndDate: ['', Validators.required],
      description: [''],
    });

    this.api.getDepartments().subscribe(res => this.departments.set(res.data?.departments || []));

    if (this.isEdit) {
      this.api.getBudget(this.budgetId).subscribe(res => {
        const b = res.data?.budget;
        this.form.patchValue({
          ...b,
          departmentId: b.departmentId?._id || b.departmentId,
          allocationDate: new Date(b.allocationDate),
          periodStartDate: new Date(b.periodStartDate),
          periodEndDate: new Date(b.periodEndDate),
        });
      });
    }
  }

  onSubmit() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    const data = this.form.value;
    const call = this.isEdit ? this.api.updateBudget(this.budgetId, data) : this.api.createBudget(data);
    call.subscribe({
      next: () => {
        this.saving.set(false);
        this.snack.open(`Budget ${this.isEdit ? 'updated' : 'created'} successfully!`, 'Close', { duration: 3000, panelClass: 'snack-success' });
        this.router.navigate(['/budgets']);
      },
      error: (e) => { this.saving.set(false); this.snack.open(e.error?.message || 'Save failed', 'Close', { duration: 4000, panelClass: 'snack-error' }); }
    });
  }
}
