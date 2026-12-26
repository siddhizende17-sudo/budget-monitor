import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-page-shell',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  template: `
    <div class="page-content">
      <div class="page-header">
        <div class="page-title">
          <h1>
            <mat-icon *ngIf="icon">{{ icon }}</mat-icon>
            {{ title }}
          </h1>
          <p *ngIf="subtitle">{{ subtitle }}</p>
        </div>
        <div class="page-actions">
          <ng-content select="[actions]"></ng-content>
        </div>
      </div>
      <ng-content></ng-content>
    </div>
  `,
  styles: [`
     .page-title h1 {
       display: flex; align-items: center; gap: 10px;
       mat-icon { font-size: 26px; color: var(--secondary); }
     }
     .page-actions { display:flex; align-items:center; justify-content:flex-end; gap:8px; flex-wrap:wrap; }
     @media (max-width: 768px) {
       .page-title h1 { font-size: 21px; gap: 8px; }
       .page-title h1 mat-icon { font-size: 23px; width:23px; height:23px; }
       .page-title p { font-size: 12px; }
       .page-actions { width:100%; justify-content:stretch; }
       .page-actions > * { min-width:0; }
     }
   `]
})
export class PageShellComponent {
  @Input() title = '';
  @Input() subtitle = '';
  @Input() icon = '';
}
