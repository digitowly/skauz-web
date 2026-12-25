import {
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { IconComponent } from '../../../../components/icon/icon.component';
import { SpeciesLookupService } from '../../../../services/species-lookup/species-lookup.service';

@Component({
  selector: 'species-picture',
  imports: [IconComponent],
  template: `
    @if (url(); as url) {
      <img [src]="url" alt="" loading="lazy" (error)="broken.set(url)" />
    } @else {
      <app-icon name="binoculars" size="size-medium" />
    }
  `,
  styleUrl: './species-picture.component.scss',
  host: { 'aria-hidden': 'true' },
})
export class SpeciesPictureComponent {
  private readonly lookup = inject(SpeciesLookupService);

  /** The scientific name where there is one, because common names depend on the language. */
  readonly species = input.required<string>();

  protected readonly broken = signal<string | null>(null);
  protected readonly url = computed(() => {
    const url = this.lookup.species(this.species())?.thumbnail;
    return url && url !== this.broken() ? url : null;
  });

  constructor() {
    effect(() => void this.lookup.load(this.species()));
  }
}
