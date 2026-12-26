import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IllustrationComponent } from '../../../components/illustration/illustration.component';
import { AnimalGroup } from '../../../services/field-guide/field-guide.model';
import { groupEmblem, groupName } from '../animal-groups';

/** A chapter in the table of contents. */
@Component({
  selector: 'chapter-row',
  imports: [IllustrationComponent, RouterLink],
  template: `
    <a [routerLink]="['/discover/guide', group().id]">
      <span class="number">{{ number() }}</span>
      <app-illustration [name]="emblem()" />
      <span class="name">{{ name() }}</span>
      <span class="dots"></span>
      <span class="count">{{ group().species_count }}</span>
    </a>
  `,
  styleUrl: './chapter-row.component.scss',
})
export class ChapterRowComponent {
  readonly group = input.required<AnimalGroup>();
  readonly number = input.required<number | null>();

  protected readonly name = computed(() => groupName(this.group().id));
  protected readonly emblem = computed(() =>
    groupEmblem(this.group().id, this.group().taxon_group),
  );
}
