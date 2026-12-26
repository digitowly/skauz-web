import { Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import {
  isSameAnimal,
  SearchResultSelectionService,
} from '../../services/search-result-selection/search-result-selection.service';
import { AnimalSearchResult } from '../../../../services/animal-search/animal-search.model';
import { animalLink } from '../../../guide/animal-link';
import { SearchResultSelectionDockComponent } from '../search-result-selection-dock/search-result-selection-dock.component';

@Component({
  selector: 'search-result-selection-list',
  imports: [SearchResultSelectionDockComponent],
  templateUrl: './search-result-selection-list.component.html',
  styleUrl: './search-result-selection-list.component.scss',
})
export class SearchResultSelectionListComponent {
  private readonly selectionService = inject(SearchResultSelectionService);
  private readonly router = inject(Router);

  readonly selections = this.selectionService.selections;

  /** Animals that aren't on the map while it shows a single one. */
  readonly hiddenCount = computed(() => {
    const only = this.selectionService.only();
    return only
      ? this.selectionService
          .followed()
          .filter((followed) => !isSameAnimal(followed, only)).length
      : 0;
  });

  open(selection: AnimalSearchResult) {
    void this.router.navigateByUrl(animalLink(selection.binomial_name));
  }

  removeSelection(selection: AnimalSearchResult) {
    this.selectionService.removeSelection(selection);
  }

  showAll() {
    this.selectionService.showAll();
  }
}
