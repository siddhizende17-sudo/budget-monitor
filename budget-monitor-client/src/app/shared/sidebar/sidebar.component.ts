import { Component, computed, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatButtonModule } from '@angular/material/button';
import { AuthService } from '../../core/auth.service';
import { ThemeService } from '../../core/theme.service';

interface NavItem {
  label: string;
  icon: string;
  route: string;
  roles?: string[];
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, MatIconModule, MatTooltipModule, MatButtonModule],
  template: `
    <aside class="sidebar" [class.collapsed]="collapsed()">
      <!-- Logo -->
      <div class="sidebar-logo">
        <div class="logo-icon">
          <mat-icon>account_balance</mat-icon>
        </div>
        <span class="logo-text" *ngIf="!collapsed()">
          <strong>BudgetMonitor</strong>
          <small>Finance Dashboard</small>
        </span>
        <button mat-icon-button class="toggle-btn" (click)="toggle()" [matTooltip]="collapsed() ? 'Expand' : 'Collapse'">
          <mat-icon>{{ collapsed() ? 'chevron_right' : 'chevron_left' }}</mat-icon>
        </button>
      </div>

      <!-- User Info -->
      <div class="sidebar-user" *ngIf="!collapsed()">
        <div class="user-avatar">{{ initials() }}</div>
        <div class="user-info">
          <span class="user-name">{{ user()?.name }}</span>
          <span class="user-role">{{ user()?.role }}</span>
        </div>
      </div>

      <!-- Nav Items -->
      <nav class="sidebar-nav">
        <a *ngFor="let item of visibleNavItems()"
           class="nav-item"
           [routerLink]="item.route"
           routerLinkActive="active"
           [matTooltip]="collapsed() ? item.label : ''"
           matTooltipPosition="right">
          <mat-icon>{{ item.icon }}</mat-icon>
          <span class="nav-label" *ngIf="!collapsed()">{{ item.label }}</span>
        </a>
      </nav>

      <!-- Bottom Actions -->
      <div class="sidebar-bottom">
        <a class="nav-item" routerLink="/admin" *ngIf="isAdmin() && !collapsed()" routerLinkActive="active">
          <mat-icon>admin_panel_settings</mat-icon>
          <span class="nav-label">Admin Panel</span>
        </a>
        <button class="nav-item" (click)="toggleTheme()" [attr.aria-label]="theme.isDark() ? 'Switch to light mode' : 'Switch to dark mode'" [matTooltip]="collapsed() ? (theme.isDark() ? 'Light mode' : 'Dark mode') : ''" matTooltipPosition="right">
          <mat-icon>{{ theme.isDark() ? 'light_mode' : 'dark_mode' }}</mat-icon>
          <span class="nav-label" *ngIf="!collapsed()">{{ theme.isDark() ? 'Light mode' : 'Dark mode' }}</span>
        </button>
        <button class="nav-item logout-btn" (click)="logout()" [matTooltip]="collapsed() ? 'Logout' : ''" matTooltipPosition="right">
          <mat-icon>logout</mat-icon>
          <span class="nav-label" *ngIf="!collapsed()">Logout</span>
        </button>
      </div>
    </aside>
  `,
  styles: [`
    .sidebar {
      width: 260px;
      min-height: 100vh;
       background: var(--sidebar-bg);
      display: flex;
      flex-direction: column;
      transition: width 0.25s ease;
      flex-shrink: 0;
      position: relative;
      z-index: 100;
    }
    .sidebar.collapsed { width: 68px; }

    .sidebar-logo {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 18px 16px;
      border-bottom: 1px solid rgba(255,255,255,0.1);
      min-height: 64px;
    }
    .logo-icon {
      width: 36px; height: 36px;
      background: var(--accent);
      border-radius: 8px;
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
      mat-icon { color: white; font-size: 20px; }
    }
    .logo-text {
      flex: 1;
      display: flex; flex-direction: column;
      strong { color: white; font-size: 14px; font-weight: 700; }
      small { color: rgba(255,255,255,0.55); font-size: 10px; }
    }
    .toggle-btn { color: rgba(255,255,255,0.6) !important; margin-left: auto; flex-shrink: 0; }

    .sidebar-user {
      display: flex; align-items: center; gap: 10px;
      padding: 14px 16px;
      border-bottom: 1px solid rgba(255,255,255,0.08);
    }
    .user-avatar {
      width: 36px; height: 36px; border-radius: 50%;
      background: var(--secondary);
      display: flex; align-items: center; justify-content: center;
      color: white; font-size: 13px; font-weight: 600; flex-shrink: 0;
    }
    .user-info { display: flex; flex-direction: column; min-width: 0; }
    .user-name { color: white; font-size: 13px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .user-role { color: rgba(255,255,255,0.5); font-size: 11px; }

    .sidebar-nav { flex: 1; padding: 12px 8px; display: flex; flex-direction: column; gap: 2px; }

    .nav-item {
      display: flex; align-items: center; gap: 12px;
      padding: 10px 12px; border-radius: 8px;
      color: rgba(255,255,255,0.7); text-decoration: none;
      font-size: 13px; font-weight: 500;
      transition: all 0.15s ease; cursor: pointer;
      border: none; background: none; width: 100%; text-align: left;
      mat-icon { font-size: 20px; width: 20px; flex-shrink: 0; }
      &:hover { background: rgba(255,255,255,0.1); color: white; }
      &.active { background: rgba(255,255,255,0.15); color: white; }
    }
    .nav-label { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

    .sidebar-bottom {
      padding: 8px 8px 16px;
      border-top: 1px solid rgba(255,255,255,0.08);
      display: flex; flex-direction: column; gap: 2px;
    }
     .logout-btn { color: rgba(255,255,255,0.6) !important; }
     .logout-btn:hover { color: #ff6b6b !important; background: rgba(255,100,100,0.1) !important; }

     @media (max-width: 768px) {
       .sidebar {
         width: 100%;
         min-height: 0;
         height: auto;
         flex: 0 0 auto;
       }
       .sidebar.collapsed { width: 100%; }
       .sidebar-logo { min-height: 56px; padding: 10px 12px; }
       .logo-icon { width: 32px; height: 32px; }
       .logo-icon mat-icon { font-size: 18px; }
       .logo-text strong { font-size: 13px; }
       .logo-text small { font-size: 9px; }
       .sidebar-user { display: none; }
       .sidebar-nav {
         flex: 0 0 auto;
         flex-direction: row;
         overflow-x: auto;
         padding: 6px 8px;
         gap: 4px;
         scrollbar-width: none;
       }
       .sidebar-nav::-webkit-scrollbar,
       .sidebar-bottom::-webkit-scrollbar { display: none; }
       .sidebar-nav .nav-item,
       .sidebar-bottom .nav-item {
         width: auto;
         flex: 0 0 auto;
         min-width: max-content;
         justify-content: center;
         padding: 8px 10px;
         gap: 6px;
       }
       .sidebar-bottom {
         flex: 0 0 auto;
         flex-direction: row;
         overflow-x: auto;
         padding: 6px 8px 8px;
         border-top: 1px solid rgba(255,255,255,0.08);
         scrollbar-width: none;
       }
     }

     @media (max-width: 420px) {
       .sidebar-logo { padding-left: 10px; padding-right: 10px; }
       .sidebar-nav .nav-item,
       .sidebar-bottom .nav-item { padding-left: 8px; padding-right: 8px; font-size: 12px; }
       .sidebar-nav .nav-item mat-icon,
       .sidebar-bottom .nav-item mat-icon { font-size: 18px; width: 18px; }
     }
   `]
})
export class SidebarComponent {
  collapsed = signal(false);
  user = computed(() => this.auth.getUser());
  isAdmin = () => this.auth.isAdmin();

  initials = computed(() => {
    const name = this.auth.getUser()?.name || '';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  });

  private readonly navItems: NavItem[] = [
    { label: 'Dashboard', icon: 'dashboard', route: '/dashboard' },
    { label: 'Budgets', icon: 'account_balance_wallet', route: '/budgets' },
    { label: 'Expenditures', icon: 'receipt_long', route: '/expenditures' },
    { label: 'Alerts', icon: 'notifications_active', route: '/alerts' },
    { label: 'Reports', icon: 'bar_chart', route: '/reports' },
  ];

  visibleNavItems = computed(() => {
    const role = this.user()?.role;
    return this.navItems.filter(item => !item.roles || item.roles.includes(role || ''));
  });

  constructor(private auth: AuthService, private router: Router, readonly theme: ThemeService) {
    this.theme.load(this.auth.getUser()?.id);
  }

  toggle() { this.collapsed.update(v => !v); }
  toggleTheme() { this.theme.toggle(); }
  logout() { this.auth.logout(); }
}
