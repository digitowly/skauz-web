import { Component, computed, inject, signal } from '@angular/core';
import { SearchResultSelectionService } from '../../services/search-result-selection/search-result-selection.service';
import { AnimalSearchResult } from '../../../../services/animal-search/animal-search.model';
import { SearchResultSelectionDockComponent } from '../search-result-selection-dock/search-result-selection-dock.component';
import { SpeciesContentService } from '../../../../services/species-content/species-content.service';
import { SpeciesOverviewModalComponent } from '../../../modals/species-overview-modal/species-overview-modal.component';
import { ModalService } from '../../../../services/modal/modal.service';

const MODAL_ID = 'species-overview';

@Component({
  selector: 'search-result-selection-list',
  imports: [SearchResultSelectionDockComponent, SpeciesOverviewModalComponent],
  templateUrl: './search-result-selection-list.component.html',
  styleUrl: './search-result-selection-list.component.scss',
})
export class SearchResultSelectionListComponent {
  private readonly selectionService = inject(SearchResultSelectionService);
  private readonly speciesContentService = inject(SpeciesContentService);
  private readonly modalService = inject(ModalService);

  readonly modalId = MODAL_ID;

  readonly selections = computed(() => this.selectionService.selections());

  readonly isVisible = computed(() => this.selections().length > 0);

  readonly selected = signal<AnimalSearchResult | null>(null);

  readonly profile = computed(
    () => this.speciesContentService.profileResource.value() || null,
  );

  readonly isProfileLoading = computed(() =>
    this.speciesContentService.profileResource.isLoading(),
  );

  select(selection: AnimalSearchResult) {
    this.speciesContentService.loadProfile(selection);
    this.selected.set(selection);
    this.modalService.open(this.modalId);
  }

  removeSelection(id: number) {
    this.selectionService.removeSelection(id);
  }

  closeModal() {
    this.modalService.close(this.modalId);
  }
}
