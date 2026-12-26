import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    TestBed.configureTestingModule({});
  });

  it('persists and restores a separate theme for each user', () => {
    const theme = TestBed.inject(ThemeService);

    theme.load('user-1');
    theme.toggle();
    expect(theme.isDark()).toBe(true);
    expect(document.documentElement.dataset['theme']).toBe('dark');

    theme.load('user-2');
    expect(theme.isDark()).toBe(false);
    expect(document.documentElement.dataset['theme']).toBe('light');

    theme.load('user-1');
    expect(theme.isDark()).toBe(true);
  });
});
