import { Injectable, signal } from '@angular/core';

const THEME_STORAGE_PREFIX = 'bm_theme_';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly _isDark = signal(false);
  readonly isDark = this._isDark.asReadonly();
  private userKey = 'guest';

  load(userId?: string): void {
    this.userKey = userId || 'guest';
    this._isDark.set(localStorage.getItem(this.storageKey()) === 'dark');
    this.applyTheme();
  }

  toggle(): void {
    this._isDark.update((isDark) => !isDark);
    localStorage.setItem(this.storageKey(), this._isDark() ? 'dark' : 'light');
    this.applyTheme();
  }

  private storageKey(): string {
    return `${THEME_STORAGE_PREFIX}${this.userKey}`;
  }

  private applyTheme(): void {
    document.documentElement.dataset['theme'] = this._isDark() ? 'dark' : 'light';
  }
}
