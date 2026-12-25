import { computed, Injectable, signal } from '@angular/core';

type Theme = 'light' | 'dark';
export type ThemeChoice = 'system' | Theme;

const ONE_YEAR_IN_SECONDS = 31536000;

@Injectable({ providedIn: 'root' })
export class UiThemeService {
  private readonly choiceSignal = signal<ThemeChoice>(storedChoice());
  readonly choice = this.choiceSignal.asReadonly();

  private readonly systemTheme = signal<Theme>('light');

  /** The theme on screen. */
  readonly theme = computed<Theme>(() => {
    const choice = this.choice();
    return choice === 'system' ? this.systemTheme() : choice;
  });

  constructor() {
    const prefersDark = globalThis.matchMedia?.('(prefers-color-scheme: dark)');
    if (prefersDark) {
      this.systemTheme.set(prefersDark.matches ? 'dark' : 'light');
      prefersDark.addEventListener('change', ({ matches }) =>
        this.systemTheme.set(matches ? 'dark' : 'light'),
      );
    }
    this.updateDom();
  }

  choose(choice: ThemeChoice) {
    this.choiceSignal.set(choice);
    const maxAge = choice === 'system' ? 0 : ONE_YEAR_IN_SECONDS;
    document.cookie = `theme=${choice}; path=/; max-age=${maxAge}`;
    this.updateDom();
  }

  private updateDom() {
    const choice = this.choice();
    if (choice === 'system') {
      document.documentElement.removeAttribute('data-theme');
    } else {
      document.documentElement.setAttribute('data-theme', choice);
    }
  }
}

function storedChoice(): ThemeChoice {
  const value = document.cookie
    .split('; ')
    .find((cookie) => cookie.startsWith('theme='))
    ?.slice('theme='.length);
  return value === 'light' || value === 'dark' ? value : 'system';
}
