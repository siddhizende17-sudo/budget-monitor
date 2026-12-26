import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSliderModule } from '@angular/material/slider';
import { SidebarComponent } from '../../shared/sidebar/sidebar.component';
import { PageShellComponent } from '../../shared/page-shell/page-shell.component';
import { ApiService } from '../../core/api.service';

@Component({
  selector: 'app-threshold-config',
  standalone: true,
  imports: [
    CommonModule, RouterModule, ReactiveFormsModule,
    MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule,
    MatSnackBarModule, MatProgressSpinnerModule, MatSliderModule,
    SidebarComponent, PageShellComponent
  ],
  template: `
    <div class="app-shell">
      <app-sidebar></app-sidebar>
      <div class="main-content">
        <app-page-shell title="Anomaly Detection Thresholds" subtitle="Configure rule-based detection sensitivity. Changes take effect immediately." icon="tune">
          <div class="loading-overlay" *ngIf="loading()"><mat-spinner diameter="40"></mat-spinner></div>

          <div class="card" style="max-width:700px" *ngIf="!loading()">
            <div class="threshold-notice">
              <mat-icon>info_outline</mat-icon>
              <p>These thresholds are stored in the database and apply to all future anomaly checks. Changing them will NOT retroactively create or remove existing alerts.</p>
            </div>

            <form [formGroup]="form" (ngSubmit)="save()">
              <!-- Under-utilization -->
              <div class="threshold-section">
                <h3><mat-icon style="color:var(--warning)">trending_down</mat-icon> Under-utilization Rule</h3>
                <p class="rule-desc">Flag a budget when utilization % is below the threshold after the specified % of the budget period has elapsed.</p>
                <div class="form-grid">
                  <mat-form-field appearance="outline">
                    <mat-label>Utilization Threshold (%)</mat-label>
                    <input matInput type="number" formControlName="underUtilizationThreshold" min="0" max="100">
                    <mat-hint>Default: 40% — flag if below this</mat-hint>
                  </mat-form-field>
                  <mat-form-field appearance="outline">
                    <mat-label>Period Elapsed Threshold (%)</mat-label>
                    <input matInput type="number" formControlName="periodElapsedThreshold" min="0" max="100">
                    <mat-hint>Default: 70% — activate after this % of period elapsed</mat-hint>
                  </mat-form-field>
                </div>
                <div class="rule-preview">
                  <mat-icon>preview</mat-icon>
                  Rule: Flag budget if utilization &lt; <strong>{{ form.get('underUtilizationThreshold')?.value }}%</strong>
                  after <strong>{{ form.get('periodElapsedThreshold')?.value }}%</strong> of the period has elapsed.
                </div>
              </div>

              <!-- Overspending -->
              <div class="threshold-section">
                <h3><mat-icon style="color:var(--error)">trending_up</mat-icon> Overspending Rule</h3>
                <p class="rule-desc">Flag a budget when total expenditure exceeds the configured percentage of the allocated amount.</p>
                <div class="form-grid">
                  <mat-form-field appearance="outline">
                    <mat-label>Overspending Threshold (%)</mat-label>
                    <input matInput type="number" formControlName="overspendingThreshold" min="1" max="200">
                    <mat-hint>Default: 100% — flag when spent exceeds allocated</mat-hint>
                  </mat-form-field>
                </div>
                <div class="rule-preview">
                  <mat-icon>preview</mat-icon>
                  Rule: Flag when total spent &gt; <strong>{{ form.get('overspendingThreshold')?.value }}%</strong> of allocated amount.
                </div>
              </div>

              <!-- Spending Spike -->
              <div class="threshold-section">
                <h3><mat-icon style="color:#2980b9">bolt</mat-icon> Spending Spike Rule</h3>
                <p class="rule-desc">Flag a transaction when it exceeds a multiple of the department's recent average spending.</p>
                <div class="form-grid">
                  <mat-form-field appearance="outline">
                    <mat-label>Spike Multiplier (×)</mat-label>
                    <input matInput type="number" formControlName="spikeMultiplier" min="1" step="0.5">
                    <mat-hint>Default: 3× — flag if transaction &gt; 3× rolling average</mat-hint>
                  </mat-form-field>
                  <mat-form-field appearance="outline">
                    <mat-label>Lookback Window (days)</mat-label>
                    <input matInput type="number" formControlName="spikeLookbackDays" min="7">
                    <mat-hint>Default: 30 days — window for calculating average</mat-hint>
                  </mat-form-field>
                </div>
                <div class="rule-preview">
                  <mat-icon>preview</mat-icon>
                  Rule: Flag if single transaction &gt; <strong>{{ form.get('spikeMultiplier')?.value }}×</strong>
                  the <strong>{{ form.get('spikeLookbackDays')?.value }}-day</strong> rolling average for the department.
                </div>
              </div>

              <div class="form-actions">
                <button mat-button type="button" (click)="reset()">Reset to Defaults</button>
                <button mat-raised-button type="submit" color="primary" [disabled]="form.invalid || saving()">
                  <mat-spinner *ngIf="saving()" diameter="18"></mat-spinner>
                  {{ saving() ? 'Saving...' : 'Save Thresholds' }}
                </button>
              </div>
            </form>

            <div class="last-updated" *ngIf="lastUpdated()">
              Last updated: {{ lastUpdated() | date:'dd MMM yyyy, HH:mm' }}
            </div>
          </div>
        </app-page-shell>
      </div>
    </div>
  `,
  styles: [`
    .threshold-notice { display:flex;gap:10px;align-items:flex-start;background:#eaf2fd;border-radius:8px;padding:14px 16px;margin-bottom:24px;font-size:13px;color:#2471a3;
      mat-icon{color:#2471a3;flex-shrink:0;} p{margin:0;line-height:1.6;} }
    .threshold-section { border-bottom:1px solid var(--border);padding-bottom:20px;margin-bottom:20px; h3{display:flex;align-items:center;gap:8px;margin-bottom:6px;font-size:15px; mat-icon{font-size:18px;}} }
    .threshold-section:last-of-type { border-bottom:none; }
    .rule-desc { font-size:13px;color:var(--text-secondary);margin-bottom:14px;line-height:1.6; }
    .rule-preview { display:flex;align-items:center;gap:8px;background:var(--bg);border-radius:8px;padding:10px 14px;font-size:13px;color:var(--text-secondary);margin-top:8px;
      mat-icon{font-size:16px;} strong{color:var(--primary);} }
    .last-updated { font-size:11px;color:var(--text-muted);text-align:right;margin-top:12px;border-top:1px solid var(--border);padding-top:10px; }
  `]
})
export class ThresholdConfigComponent implements OnInit {
  form!: FormGroup;
  loading = signal(true);
  saving = signal(false);
  lastUpdated = signal<string | null>(null);

  readonly defaults = { underUtilizationThreshold: 40, periodElapsedThreshold: 70, overspendingThreshold: 100, spikeMultiplier: 3, spikeLookbackDays: 30 };

  constructor(private api: ApiService, private fb: FormBuilder, private snack: MatSnackBar) {}

  ngOnInit() {
    this.form = this.fb.group({
      underUtilizationThreshold: [40, [Validators.required, Validators.min(0), Validators.max(100)]],
      periodElapsedThreshold: [70, [Validators.required, Validators.min(0), Validators.max(100)]],
      overspendingThreshold: [100, [Validators.required, Validators.min(1), Validators.max(200)]],
      spikeMultiplier: [3, [Validators.required, Validators.min(1)]],
      spikeLookbackDays: [30, [Validators.required, Validators.min(7)]],
    });

    this.api.getThresholds().subscribe({
      next: (res) => {
        const c = res.data?.config;
        if (c) { this.form.patchValue(c); this.lastUpdated.set(c.updatedAt); }
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  save() {
    if (this.form.invalid) return;
    this.saving.set(true);
    this.api.updateThresholds(this.form.value).subscribe({
      next: (res) => {
        this.saving.set(false);
        this.lastUpdated.set(res.data?.config?.updatedAt);
        this.snack.open('Thresholds saved successfully!', 'Close', { duration: 3000, panelClass: 'snack-success' });
      },
      error: (e) => { this.saving.set(false); this.snack.open(e.error?.message || 'Save failed', 'Close', { duration: 4000, panelClass: 'snack-error' }); }
    });
  }

  reset() {
    this.form.patchValue(this.defaults);
    this.snack.open('Reset to defaults — click Save to apply', 'Close', { duration: 4000 });
  }
}
