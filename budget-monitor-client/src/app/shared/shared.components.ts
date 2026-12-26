import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

type AlertType = 'Under-utilization' | 'Overspending' | 'Spending Spike';
type SeverityLevel = 'Low' | 'Medium' | 'High' | 'Critical';
type AlertStatus = 'Open' | 'Acknowledged' | 'Resolved';

@Component({
  selector: 'app-alert-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span class="badge" [ngClass]="badgeClass" [attr.aria-label]="'Alert: ' + text">
      {{ text }}
    </span>
  `,
})
export class AlertBadgeComponent {
  @Input() type: 'severity' | 'status' | 'alertType' = 'severity';
  @Input() value = '';

  get text(): string { return this.value; }

  get badgeClass(): string {
    if (this.type === 'severity') {
      const map: Record<string, string> = {
        'Low': 'badge-low', 'Medium': 'badge-medium', 'High': 'badge-high', 'Critical': 'badge-critical'
      };
      return map[this.value] || 'badge-low';
    }
    if (this.type === 'status') {
      const map: Record<string, string> = {
        'Open': 'badge-open', 'Acknowledged': 'badge-acknowledged', 'Resolved': 'badge-resolved'
      };
      return map[this.value] || '';
    }
    return '';
  }
}

@Component({
  selector: 'app-utilization-bar',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="util-bar-wrap">
      <div class="util-label">
        <span [attr.aria-label]="'Status: ' + statusLabel">{{ statusLabel }}</span>
        <span>{{ pct | number:'1.1-1' }}%</span>
      </div>
      <div class="util-bar" role="progressbar" [attr.aria-valuenow]="pct" aria-valuemin="0" aria-valuemax="100">
        <div class="util-fill" [class]="fillClass" [style.width.%]="displayPct"></div>
      </div>
    </div>
  `,
})
export class UtilizationBarComponent {
  @Input() pct = 0;

  get displayPct(): number { return Math.min(this.pct, 100); }

  get fillClass(): string {
    if (this.pct < 40) return 'util-fill util-warn';
    if (this.pct > 100) return 'util-fill util-danger';
    return 'util-fill util-ok';
  }

  get statusLabel(): string {
    if (this.pct < 40) return 'Under-utilized';
    if (this.pct > 100) return 'Overspent';
    return 'On Track';
  }
}
