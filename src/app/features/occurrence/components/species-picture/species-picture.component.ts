import { Component, computed, input, signal } from '@angular/core';
import { IconComponent } from '../../../../components/icon/icon.component';

@Component({
  selector: 'species-picture',
  imports: [IconComponent],
  template: `
    @if (shown(); as url) {
      <img [src]="url" alt="" loading="lazy" (error)="broken.set(url)" />
    } @else {
      <app-icon name="binoculars" size="size-medium" />
    }
  `,
  styleUrl: './species-picture.component.scss',
  host: { 'aria-hidden': 'true' },
})
export class SpeciesPictureComponent {
  readonly url = input<string | null>();

  protected readonly broken = signal<string | null>(null);
  protected readonly shown = computed(() => {
    const url = this.url();
    return url && url !== this.broken() ? url : null;
  });
}
