import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { IconComponent } from '../../../components/icon/icon.component';
import { SpeciesImage } from '../../../services/species-content/species-content.model';
import { photoCredit } from '../animal-facts';

/** The photos of an animal, large on black. */
@Component({
  selector: 'photo-viewer',
  imports: [IconComponent],
  templateUrl: './photo-viewer.component.html',
  styleUrl: './photo-viewer.component.scss',
})
export class PhotoViewerComponent {
  readonly title = input.required<string>();
  readonly photos = input.required<SpeciesImage[]>();

  private readonly dialog =
    viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly stage = viewChild.required<ElementRef<HTMLElement>>('stage');

  protected readonly isOpen = signal(false);
  protected readonly index = signal(0);
  protected readonly photo = computed<SpeciesImage | undefined>(
    () => this.photos()[this.index()],
  );
  protected readonly photoCredit = photoCredit;

  constructor() {
    // Added here, because a listener in the template would check the page on every scrolled pixel.
    afterNextRender(() =>
      this.stage().nativeElement.addEventListener(
        'scroll',
        () => this.follow(),
        { passive: true },
      ),
    );
  }

  open(index: number) {
    this.isOpen.set(true);
    this.dialog().nativeElement.showModal();
    this.show(index);
  }

  close() {
    this.dialog().nativeElement.close();
  }

  /** At once, so no photo in between is announced. */
  protected show(index: number) {
    this.index.set(index);
    // The photos are only drawn once the dialog is open.
    requestAnimationFrame(() => {
      const stage = this.stage().nativeElement;
      stage.scrollTo({
        left: index * stage.clientWidth,
        behavior: 'instant',
      });
    });
  }

  protected photoLabel(index: number) {
    return $localize`:@@photoNumber:Photo ${index + 1}:number:`;
  }

  private follow() {
    const stage = this.stage().nativeElement;
    if (!stage.clientWidth) return;
    const index = Math.round(stage.scrollLeft / stage.clientWidth);
    this.index.set(Math.max(0, Math.min(index, this.photos().length - 1)));
  }
}
