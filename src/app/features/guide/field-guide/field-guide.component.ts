import {
  afterNextRender,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  viewChild,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { IconComponent } from '../../../components/icon/icon.component';
import { PageBarComponent } from '../../../components/page-bar/page-bar.component';
import { SpeciesPictureComponent } from '../../occurrence/components/species-picture/species-picture.component';
import { animalLink } from '../animal-link';
import { GuideSearchService } from './guide-search.service';

/** Looks up an animal in the field guide. */
@Component({
  selector: 'look-up',
  imports: [
    IconComponent,
    PageBarComponent,
    RouterLink,
    SpeciesPictureComponent,
  ],
  templateUrl: './look-up.component.html',
  styleUrl: './look-up.component.scss',
})
export class LookUpComponent {
  private readonly search = inject(GuideSearchService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly field =
    viewChild.required<ElementRef<HTMLInputElement>>('field');

  protected readonly query = this.search.query;
  protected readonly isLoading = this.search.isLoading;
  protected readonly hasFailed = this.search.isNotAvailable;
  protected readonly animals = computed(
    () => this.search.resource.value()?.data,
  );
  protected readonly needsMore = computed(() => this.query().length < 3);
  protected readonly animalLink = animalLink;

  constructor() {
    const asked = this.askedInAddress();
    if (asked !== this.query() || this.hasFailed()) {
      this.search.searchAnimals(asked);
    }
    afterNextRender(() => {
      if (!asked) this.field().nativeElement.focus();
    });
    effect(() => this.keepInAddress(this.search.debouncedQuery()));
  }

  protected lookUp(query: string) {
    this.search.searchAnimals(query);
  }

  /** Once typing pauses, so going back from an animal or reloading the page asks the same again. */
  private keepInAddress(query: string) {
    if (query !== this.query() || query === this.askedInAddress()) return;
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { q: query || null },
      replaceUrl: true,
    });
  }

  private askedInAddress() {
    return this.route.snapshot.queryParamMap.get('q') ?? '';
  }

  protected retry() {
    this.search.searchAnimals(this.query());
  }
}
