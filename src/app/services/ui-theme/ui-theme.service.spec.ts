import { describe, beforeEach, afterEach, it, expect, vi } from 'vitest';
import { UiThemeService } from './ui-theme.service';

function clearThemeCookie() {
  document.cookie = 'theme=; path=/; max-age=0';
}

describe('UiThemeService', () => {
  let reportSystemTheme: (event: { matches: boolean }) => void;

  function prefersDark(matches: boolean) {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: matches && query === '(prefers-color-scheme: dark)',
      addEventListener: (_: string, listener: typeof reportSystemTheme) => {
        reportSystemTheme = listener;
      },
    }));
  }

  const themeInDom = () => document.documentElement.getAttribute('data-theme');

  beforeEach(() => {
    clearThemeCookie();
    document.documentElement.removeAttribute('data-theme');
    prefersDark(true);
  });

  afterEach(() => {
    clearThemeCookie();
    vi.unstubAllGlobals();
  });

  it('follows the system and leaves the DOM to CSS until a theme is chosen', () => {
    const service = new UiThemeService();

    expect(service.choice()).toBe('system');
    expect(service.theme()).toBe('dark');
    expect(themeInDom()).toBeNull();
  });

  it('notices when the system changes', () => {
    const service = new UiThemeService();

    reportSystemTheme({ matches: false });
    expect(service.theme()).toBe('light');

    reportSystemTheme({ matches: true });
    expect(service.theme()).toBe('dark');
  });

  it('follows a light system theme', () => {
    prefersDark(false);

    expect(new UiThemeService().theme()).toBe('light');
  });

  it('falls back to light when the browser cannot report the system theme', () => {
    vi.stubGlobal('matchMedia', undefined);

    expect(new UiThemeService().theme()).toBe('light');
  });

  it('remembers the chosen theme', () => {
    new UiThemeService().choose('light');
    document.documentElement.removeAttribute('data-theme');

    const service = new UiThemeService();

    expect(service.choice()).toBe('light');
    expect(service.theme()).toBe('light');
    expect(themeInDom()).toBe('light');
  });

  it('goes back to the system', () => {
    const service = new UiThemeService();
    service.choose('light');

    service.choose('system');

    expect(service.theme()).toBe('dark');
    expect(themeInDom()).toBeNull();
    expect(document.cookie).not.toContain('theme=');
  });

  it('ignores an unknown stored theme', () => {
    document.cookie = 'theme=sepia; path=/';

    expect(new UiThemeService().choice()).toBe('system');
  });
});
