import { AnimalSearchApiResponse } from '../animal-search/animal-search.model';

/** The two halves of the field guide. */
export type AnimalKind = 'birds' | 'mammals';

export interface AnimalGroup {
  id: string;
  taxon_group: AnimalKind;
  species_count: number;
}

export interface AnimalListResponse extends AnimalSearchApiResponse {
  pagination: { total_items: number; total_pages: number };
}
