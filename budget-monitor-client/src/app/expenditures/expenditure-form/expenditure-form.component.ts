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
import { AuthService } from '../../core/auth.service';

const CATEGORIES = ['Personnel','Operations','Capital Expenditure','Research & Development','Infrastructure','IT & Technology','Training & Development','Travel & Logistics','Procurement','Grants & Subsidies','Miscellaneous'];

@Component({
  selector: 'app-expenditure-form',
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
        <app-page-shell [title]="isEdit ? 'Edit Expenditure' : 'Record Expenditure'" icon="receipt_long">
          <div actions>
            <button mat-button routerLink="/expenditures"><mat-icon>arrow_back</mat-icon> Back</button>
          </div>

          <div class="card" style="max-width:800px">
            <form [formGroup]="form" (ngSubmit)="onSubmit()">
              <div class="form-grid">
                <mat-form-field appearance="outline">
                  <mat-label>Budget</mat-label>
                  <mat-select formControlName="budgetId" (selectionChange)="onBudgetChange($event.value)">
                    <mat-option *ngFor="let b of budgets()" [value]="b._id">{{ b.title }} ({{ b.financialYear }})</mat-option>
                  </mat-select>
                  <mat-error>Budget is required</mat-error>
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>Transaction Date</mat-label>
                  <input matInput [matDatepicker]="dp" formControlName="transactionDate">
                  <mat-datepicker-toggle matIconSuffix [for]="dp"></mat-datepicker-toggle>
                  <mat-datepicker #dp></mat-datepicker>
                  <mat-error>Date is required</mat-error>
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>Amount Spent (₹)</mat-label>
                  <mat-icon matPrefix>currency_rupee</mat-icon>
                  <input matInput type="number" formControlName="amountSpent" min="0.01">
                  <mat-error>Must be greater than 0</mat-error>
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>Expense Category</mat-label>
                  <mat-select formControlName="expenseCategory">
                    <mat-option *ngFor="let c of categories" [value]="c">{{ c }}</mat-option>
                  </mat-select>
                  <mat-error>Category is required</mat-error>
                </mat-form-field>

                <mat-form-field appearance="outline" class="form-full">
                  <mat-label>Description</mat-label>
                  <input matInput formControlName="description" placeholder="Describe the expenditure...">
                  <mat-error>Description is required</mat-error>
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>Vendor / Supplier</mat-label>
                  <input matInput formControlName="vendorName" placeholder="Vendor name (optional)">
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>Invoice Number</mat-label>
                  <input matInput formControlName="invoiceNumber" placeholder="INV-2024-001">
                </mat-form-field>

                <mat-form-field appearance="outline" class="form-full">
                  <mat-label>Notes (optional)</mat-label>
                  <textarea matInput formControlName="notes" rows="2"></textarea>
                </mat-form-field>

                <!-- File Upload -->
                <div class="form-full">
                  <div style="margin-bottom:8px;font-size:13px;font-weight:500;color:var(--text-secondary)">Supporting Document (PDF/Image, max 5MB)</div>
                  <div class="upload-zone" (click)="fileInput.click()" [class.has-file]="selectedFile()">
                    <input #fileInput type="file" accept=".pdf,.jpg,.jpeg,.png" style="display:none" (change)="onFileChange($event)">
                    <mat-icon>{{ selectedFile() ? 'check_circle' : 'upload_file' }}</mat-icon>
                    <span>{{ selectedFile()?.name || 'Click to upload or drag file here' }}</span>
                    <small>PDF, JPG, PNG — max 5MB</small>
                  </div>
                </div>
              </div>

              <!-- Budget utilization preview -->
              <div class="util-preview" *ngIf="selectedBudget()">
                <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px">
                  <span>Budget: {{ selectedBudget().title }}</span>
                  <span>{{ selectedBudget().utilizationPercentage | number:'1.1-1' }}% utilized</span>
                </div>
                <div class="util-bar"><div class="util-fill" [class]="utilizationClass()" [style.width.%]="Math.min(selectedBudget().utilizationPercentage, 100)"></div></div>
                <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text-muted);margin-top:4px">
                  <span>Allocated: ₹{{ selectedBudget().allocatedAmount | number:'1.0-0' }}</span>
                  <span>Spent: ₹{{ selectedBudget().totalSpent | number:'1.0-0' }}</span>
                </div>
              </div>

              <div class="form-actions">
                <button mat-button type="button" routerLink="/expenditures">Cancel</button>
                <button mat-raised-button type="submit" color="primary" [disabled]="form.invalid || saving()">
                  <mat-spinner *ngIf="saving()" diameter="18" style="margin-right:8px"></mat-spinner>
                  {{ saving() ? 'Saving...' : (isEdit ? 'Update' : 'Record Expenditure') }}
                </button>
              </div>
            </form>
          </div>
        </app-page-shell>
      </div>
    </div>
  `,
  styles: [`
    .upload-zone {
      border: 2px dashed var(--border); border-radius: 8px; padding: 24px;
      display: flex; flex-direction: column; align-items: center; gap: 6px;
      cursor: pointer; transition: all 0.2s; color: var(--text-muted);
      mat-icon { font-size: 36px; width: 36px; height: 36px; }
      small { font-size: 11px; }
      &:hover { border-color: var(--primary); background: #f8fafc; }
      &.has-file { border-color: var(--success); color: var(--success); background: #f0faf5; }
    }
    .util-preview { background: var(--bg); border-radius: 8px; padding: 12px; margin-top: 12px; }
    .util-bar { height: 6px; background: var(--border); border-radius: 4px; overflow: hidden; }
    .util-fill { height: 100%; border-radius: 4px; }
    .util-ok { background: var(--success); }
    .util-warn { background: var(--warning); }
    .util-danger { background: var(--error); }
  `]
})
export class ExpenditureFormComponent implements OnInit {
  Math = Math;
  form!: FormGroup;
  isEdit = false;
  expId = '';
  saving = signal(false);
  budgets = signal<any[]>([]);
  selectedBudget = signal<any>(null);
  selectedFile = signal<File | null>(null);
  categories = CATEGORIES;

  utilizationClass = () => {
    const u = this.selectedBudget()?.utilizationPercentage || 0;
    return u < 40 ? 'util-warn' : u > 100 ? 'util-danger' : 'util-ok';
  };

  constructor(
    private fb: FormBuilder, private api: ApiService, private auth: AuthService,
    private router: Router, private route: ActivatedRoute, private snack: MatSnackBar
  ) {}

  ngOnInit() {
    this.expId = this.route.snapshot.params['id'];
    this.isEdit = !!this.expId;

    this.form = this.fb.group({
      budgetId: ['', Validators.required],
      departmentId: ['', Validators.required],
      transactionDate: [new Date(), Validators.required],
      amountSpent: ['', [Validators.required, Validators.min(0.01)]],
      expenseCategory: ['', Validators.required],
      description: ['', Validators.required],
      vendorName: [''],
      invoiceNumber: [''],
      notes: [''],
    });

    // Pre-fill budgetId from query param
    const qBudget = this.route.snapshot.queryParams['budgetId'];
    if (qBudget) { this.form.patchValue({ budgetId: qBudget }); }

    this.api.getBudgets({ status: 'Active', limit: '100' }).subscribe(res => {
      this.budgets.set(res.data?.budgets || []);
      if (qBudget) { this.onBudgetChange(qBudget); }
    });

    if (this.isEdit) {
      this.api.getExpenditure(this.expId).subscribe(res => {
        const e = res.data?.expenditure;
        this.form.patchValue({ ...e, budgetId: e.budgetId?._id, departmentId: e.departmentId?._id, transactionDate: new Date(e.transactionDate) });
        this.onBudgetChange(e.budgetId?._id);
      });
    }
  }

  onBudgetChange(budgetId: string) {
    const b = this.budgets().find(x => x._id === budgetId);
    if (b) {
      this.selectedBudget.set(b);
      this.form.patchValue({ departmentId: b.departmentId?._id || b.departmentId });
    }
  }

  onFileChange(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) this.selectedFile.set(file);
  }

  onSubmit() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    const fd = new FormData();
    Object.entries(this.form.value).forEach(([k, v]) => { if (v != null) fd.append(k, v as any); });
    if (this.selectedFile()) fd.append('supportingDocument', this.selectedFile()!);

    const call = this.isEdit ? this.api.updateExpenditure(this.expId, fd) : this.api.createExpenditure(fd);
    call.subscribe({
      next: () => {
        this.saving.set(false);
        this.snack.open(`Expenditure ${this.isEdit ? 'updated' : 'recorded'}!`, 'Close', { duration: 3000, panelClass: 'snack-success' });
        this.router.navigate(['/expenditures']);
      },
      error: (e) => { this.saving.set(false); this.snack.open(e.error?.message || 'Save failed', 'Close', { duration: 4000, panelClass: 'snack-error' }); }
    });
  }
}
