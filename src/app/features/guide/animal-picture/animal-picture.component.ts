import {
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  linkedSignal,
} from '@angular/core';
import { IllustrationComponent } from '../../../components/illustration/illustration.component';
import { AnimalSearchResult } from '../../../services/animal-search/animal-search.model';
import { AnimalKind } from '../../../services/field-guide/field-guide.model';
import { groupEmblem } from '../animal-groups';

/** Wikimedia turns photos down when many are asked for at once, and names a wait of about ten seconds. */
const WAIT_MS = 12_000;
const TRIES = 3;

/** A photo of exactly this animal, or else the emblem of its group. */
@Component({
  selector: 'animal-picture',
  imports: [IllustrationComponent],
  template: `
    @if (photo().isShown) {
      <img
        [src]="photo().url"
        alt=""
        loading="lazy"
        decoding="async"
        (error)="tryLater()"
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

  private readonly url = computed(() => this.animal().thumbnail);
  protected readonly photo = linkedSignal(() => ({
    url: this.url(),
    isShown: !!this.url(),
    tries: 1,
  }));
  protected readonly emblem = computed(() =>
    groupEmblem(this.animal().group, this.kind()),
  );
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected tryLater() {
    const failed = this.photo();
    this.photo.set({ ...failed, isShown: false });
    if (failed.tries >= TRIES) return;
    this.timer = setTimeout(() => {
      if (this.url() !== failed.url) return;
      this.photo.set({ ...failed, tries: failed.tries + 1 });
    }, WAIT_MS * failed.tries);
  }
}
