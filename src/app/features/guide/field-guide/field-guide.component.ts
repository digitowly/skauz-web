import {
  afterNextRender,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  untracked,
  viewChild,
} from '@angular/core';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { IconComponent } from '../../../components/icon/icon.component';
import { IllustrationComponent } from '../../../components/illustration/illustration.component';
import { PageBarComponent } from '../../../components/page-bar/page-bar.component';
import { AnimalKind } from '../../../services/field-guide/field-guide.model';
import { FieldGuideService } from '../../../services/field-guide/field-guide.service';
import { groupName, KIND_NAMES } from '../animal-groups';
import { AnimalIndexComponent } from '../animal-index/animal-index.component';
import { AnimalRowComponent } from '../animal-row/animal-row.component';
import { ChapterRowComponent } from '../chapter-row/chapter-row.component';
import { GuideSearchService } from './guide-search.service';

const MIN_LETTERS = 3;

/** The first pages of the field guide: its contents, the index from A to Z, and the search through both. */
@Component({
  selector: 'field-guide',
  imports: [
    AnimalIndexComponent,
    AnimalRowComponent,
    ChapterRowComponent,
    IconComponent,
    IllustrationComponent,
    PageBarComponent,
  ],
  templateUrl: './field-guide.component.html',
  styleUrl: './field-guide.component.scss',
})
export class FieldGuideComponent {
  /** Both stand in the address, so the way back leads to the same page of the book. */
  readonly view = input<string>();
  readonly kind = input<string>();

  private readonly guide = inject(FieldGuideService);
  private readonly search = inject(GuideSearchService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly field =
    viewChild.required<ElementRef<HTMLInputElement>>('field');

  protected readonly kinds: AnimalKind[] = ['birds', 'mammals'];
  protected readonly kindNames = KIND_NAMES;
  protected readonly showsIndex = computed(() => this.view() === 'index');
  protected readonly half = computed<AnimalKind>(() =>
    this.kind() === 'mammals' ? 'mammals' : 'birds',
  );

  private readonly chapters = computed(() =>
    this.guide.groups().filter(({ id }) => groupName(id)),
  );
  protected readonly halfChapters = computed(() =>
    this.chaptersOf(this.half()),
  );
  protected readonly entryCount = computed(() =>
    this.halfChapters().reduce((sum, group) => sum + group.species_count, 0),
  );
  protected readonly indexList = computed(() => this.guide.index(this.half()));
  protected readonly hasFailed = computed(() =>
    this.showsIndex()
      ? this.indexList().hasFailed()
      : this.guide.groupsResource.status() === 'error',
  );

  protected readonly query = this.search.query;
  protected readonly isSearching = this.search.isLoading;
  protected readonly searchHasFailed = this.search.isNotAvailable;
  protected readonly needsMore = computed(
    () => this.query().length < MIN_LETTERS,
  );
  protected readonly foundAnimals = computed(
    () => this.search.resource.value()?.data,
  );
  protected readonly foundChapters = computed(() => {
    const query = this.query().toLowerCase();
    return this.chapters().filter(({ id }) =>
      groupName(id).toLowerCase().includes(query),
    );
  });

  constructor() {
    const asked = this.askedInAddress();
    if (asked !== this.query() || this.searchHasFailed()) {
      this.search.searchAnimals(asked);
    }
    const state = this.router.currentNavigation()?.extras.state;
    afterNextRender(() => {
      if (state?.['lookUp']) this.field().nativeElement.focus();
    });
    effect(() => this.keepInAddress(this.search.debouncedQuery()));
    effect(() => {
      if (!this.showsIndex()) return;
      const list = this.indexList();
      untracked(() => void list.loadAll());
    });
  }

  protected chaptersOf(kind: AnimalKind) {
    return this.chapters().filter(({ taxon_group }) => taxon_group === kind);
  }

  protected chapterNumber(group: string) {
    return this.guide.chapterNumber(group);
  }

  protected openView(view: 'index' | null) {
    this.search.searchAnimals('');
    this.turnTo({ view, q: null });
  }

  protected openHalf(kind: AnimalKind) {
    this.turnTo({ kind: kind === 'birds' ? null : kind });
  }

  protected lookUp(query: string) {
    this.search.searchAnimals(query);
  }

  protected retry() {
    if (this.showsIndex()) void this.indexList().loadAll();
    else this.guide.groupsResource.reload();
  }

  protected retrySearch() {
    this.search.searchAnimals(this.query());
  }

  /** Once typing pauses, so going back from an animal or reloading the page asks the same again. */
  private keepInAddress(query: string) {
    if (query !== this.query() || query === this.askedInAddress()) return;
    this.turnTo({ q: query || null });
  }

  private askedInAddress() {
    return this.route.snapshot.queryParamMap.get('q') ?? '';
  }

  private turnTo(queryParams: Params) {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }
}
