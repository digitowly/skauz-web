import { Component, computed, ElementRef, inject, input } from '@angular/core';
import { AnimalSearchResult } from '../../../services/animal-search/animal-search.model';
import { AnimalKind } from '../../../services/field-guide/field-guide.model';
import { AnimalRowComponent } from '../animal-row/animal-row.component';

interface LetterSection {
  letter: string;
  animals: AnimalSearchResult[];
}

/** All animals from A to Z, with the letters at the edge to jump to. */
@Component({
  selector: 'animal-index',
  imports: [AnimalRowComponent],
  templateUrl: './animal-index.component.html',
  styleUrl: './animal-index.component.scss',
})
export class AnimalIndexComponent {
  readonly animals = input.required<AnimalSearchResult[]>();
  readonly kind = input.required<AnimalKind>();

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);

  /** They come sorted, and the animals of a letter always stand together. */
  protected readonly sections = computed(() => {
    const sections: LetterSection[] = [];
    for (const animal of this.animals()) {
      const letter = animal.letter || '#';
      const last = sections[sections.length - 1];
      if (last?.letter === letter) last.animals.push(animal);
      else sections.push({ letter, animals: [animal] });
    }
    return sections;
  });

  protected jumpTo(letter: string) {
    this.element.nativeElement
      .querySelector(`section[data-letter="${letter}"]`)
      ?.scrollIntoView();
  }

  /** Sliding along the letters turns the pages. */
  protected slide(event: PointerEvent) {
    if (!event.buttons) return;
    const letter = document
      .elementFromPoint(event.clientX, event.clientY)
      ?.closest<HTMLElement>('[data-jump]')?.dataset['jump'];
    if (letter) this.jumpTo(letter);
  }
}
