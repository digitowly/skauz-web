import {
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  untracked,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { PageBarComponent } from '../../../components/page-bar/page-bar.component';
import { FieldGuideService } from '../../../services/field-guide/field-guide.service';
import { SearchResultSelectionService } from '../../search/services/search-result-selection/search-result-selection.service';
import { groupName } from '../animal-groups';
import { animalLink } from '../animal-link';
import { AnimalPictureComponent } from '../animal-picture/animal-picture.component';

/** A chapter of the field guide, with its animals as plates. */
@Component({
  selector: 'guide-chapter',
  imports: [AnimalPictureComponent, PageBarComponent, RouterLink],
  templateUrl: './chapter.component.html',
  styleUrl: './chapter.component.scss',
})
export class ChapterComponent {
  /** The id of the group, from the address. */
  readonly group = input.required<string>();

  private readonly guide = inject(FieldGuideService);
  private readonly selections = inject(SearchResultSelectionService);
  private readonly end = viewChild<ElementRef<HTMLElement>>('end');

  protected readonly name = computed(() => groupName(this.group()));
  protected readonly number = computed(() =>
    this.guide.chapterNumber(this.group()),
  );
  protected readonly chapter = computed(() =>
    this.guide.groups().find(({ id }) => id === this.group()),
  );
  protected readonly kind = computed(
    () => this.chapter()?.taxon_group ?? 'birds',
  );
  protected readonly previous = computed(() => this.neighbour(-1));
  protected readonly next = computed(() => this.neighbour(1));

  protected readonly list = computed(() => this.guide.chapter(this.group()));
  protected readonly plates = computed(() => {
    const followed = new Set(
      this.selections.followed().map(({ taxonKey }) => taxonKey),
    );
    return this.list()
      .animals()
      .map((animal, index) => ({
        animal,
        number: index + 1,
        link: animalLink(animal.binomial_name),
        isFollowed: followed.has(animal.taxonKey),
      }));
  });

  constructor() {
    effect(() => {
      const list = this.list();
      untracked(() => {
        if (this.name() && !list.animals().length) void list.loadMore();
      });
    });
    this.loadMoreAtTheEnd();
  }

  protected loadMore() {
    void this.list().loadMore();
  }

  /** Watches again after every page, because the end can still be in sight. */
  private loadMoreAtTheEnd() {
    effect((onCleanup) => {
      const end = this.end()?.nativeElement;
      this.list().animals();
      if (!end || typeof IntersectionObserver === 'undefined') return;
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) this.loadMore();
        },
        { rootMargin: '600px' },
      );
      observer.observe(end);
      onCleanup(() => observer.disconnect());
    });
  }

  private neighbour(step: number) {
    const number = this.number();
    const group = number ? this.guide.groups()[number - 1 + step] : undefined;
    return group && { id: group.id, name: groupName(group.id) };
  }
}
