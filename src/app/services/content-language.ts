import { inject, LOCALE_ID } from '@angular/core';

/** The names and texts of the animals come in the language of the app. */
export function injectContentLanguage(): 'de' | 'en' {
  return inject(LOCALE_ID).startsWith('de') ? 'de' : 'en';
}
