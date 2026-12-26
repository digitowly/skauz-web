import { Component, computed, input, signal } from '@angular/core';
import { IllustrationComponent } from '../../../components/illustration/illustration.component';
import { AnimalSearchResult } from '../../../services/animal-search/animal-search.model';
import { AnimalKind } from '../../../services/field-guide/field-guide.model';
import { groupEmblem } from '../animal-groups';

/** A photo of exactly this animal, or else the emblem of its group. */
@Component({
  selector: 'animal-picture',
  imports: [IllustrationComponent],
  template: `
    @if (photo(); as url) {
      <img
        [src]="url"
        alt=""
        loading="lazy"
        decoding="async"
        (error)="broken.set(url)"
      />
    } @else {
      <app-illustration [name]="emblem()" />
    }
  `,
  styles: `
    :host {
      display: block;
      overflow: hidden;
    }

    img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  `,
  host: { 'aria-hidden': 'true' },
})
export class AnimalPictureComponent {
  readonly animal = input.required<AnimalSearchResult>();
  readonly kind = input<AnimalKind>('birds');

  protected readonly broken = signal<string | null>(null);
  protected readonly photo = computed(() => {
    const url = this.animal().thumbnail;
    return url && url !== this.broken() ? url : null;
  });
  protected readonly emblem = computed(() =>
    groupEmblem(this.animal().group, this.kind()),
  );
}
