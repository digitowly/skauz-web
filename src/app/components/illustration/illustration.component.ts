import { Component, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { ICONS, IconName } from '../../illustrations.generated';

export type IllustrationName = IconName;

/** The colour an emblem is drawn on, to continue it beyond its edges. */
export function illustrationColour(name: IllustrationName): string {
  return ICONS[name].match(/fill="(#\w+)"/)?.[1] ?? '';
}

/** A drawing in its own colours. It only decorates, so the text next to it says what it shows. */
@Component({
  selector: 'app-illustration',
  template: `<span [innerHTML]="svg()"></span>`,
  styles: `
    :host,
    span {
      display: block;
    }
  `,
  host: { 'aria-hidden': 'true' },
})
export class IllustrationComponent {
  private readonly sanitizer = inject(DomSanitizer);

  readonly name = input.required<IllustrationName>();
  protected readonly svg = computed(() =>
    this.sanitizer.bypassSecurityTrustHtml(ICONS[this.name()]),
  );
}
