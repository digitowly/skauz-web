import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  viewChild,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { IconComponent } from '../../../components/icon/icon.component';
import { PageBarComponent } from '../../../components/page-bar/page-bar.component';
import { AnimalSearchService } from '../../../services/animal-search/animal-search.service';
import { SpeciesPictureComponent } from '../../occurrence/components/species-picture/species-picture.component';
import { animalLink } from '../animal-link';

/** Looks up an animal in the field guide. The search has its own service, so the map keeps its own. */
@Component({
  selector: 'look-up',
  imports: [
    IconComponent,
    PageBarComponent,
    RouterLink,
    SpeciesPictureComponent,
  ],
  providers: [AnimalSearchService],
  templateUrl: './look-up.component.html',
  styleUrl: './look-up.component.scss',
})
export class LookUpComponent {
  private readonly search = inject(AnimalSearchService);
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
    const query = this.route.snapshot.queryParamMap.get('q');
    if (query) this.search.searchAnimals(query);
    afterNextRender(() => this.field().nativeElement.focus());
  }

  /** Kept in the address, so the results are still there on the way back from an animal. */
  protected lookUp(query: string) {
    this.search.searchAnimals(query);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { q: query.trim() || null },
      replaceUrl: true,
    });
  }

  protected retry() {
    this.search.searchAnimals(this.query());
  }
}
