import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AnimalSearchResult } from '../../../services/animal-search/animal-search.model';
import { AnimalKind } from '../../../services/field-guide/field-guide.model';
import { groupName } from '../animal-groups';
import { animalLink } from '../animal-link';
import { AnimalPictureComponent } from '../animal-picture/animal-picture.component';

/** An animal in the index and in the results of a search. */
@Component({
  selector: 'animal-row',
  imports: [AnimalPictureComponent, RouterLink],
  template: `
    <a [routerLink]="link()">
      <animal-picture [animal]="animal()" [kind]="kind()" />
      <span class="names">
        <b>{{ animal().name }}</b>
        <i lang="la">{{ animal().binomial_name }}</i>
      </span>
      @if (group(); as group) {
        <span class="group">{{ group }}</span>
      }
    </a>
  `,
  styleUrl: './animal-row.component.scss',
})
export class AnimalRowComponent {
  readonly animal = input.required<AnimalSearchResult>();
  readonly kind = input<AnimalKind>('birds');

  protected readonly link = computed(() =>
    animalLink(this.animal().binomial_name),
  );
  protected readonly group = computed(() => groupName(this.animal().group));
}
