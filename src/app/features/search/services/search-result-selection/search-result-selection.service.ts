import { computed, Injectable, signal } from '@angular/core';
import { AnimalSearchResult } from '../../../../services/animal-search/animal-search.model';
import {
  ClientStorageService,
  ClientStorageKey,
} from '../../../../services/client-storage/client-storage.service';

export type SearchResultSelection = AnimalSearchResult;

/** Ids change when the species are imported again, the taxon doesn't. */
export function isSameAnimal(
  one: SearchResultSelection,
  other: SearchResultSelection,
): boolean {
  return one.taxonKey === other.taxonKey;
}

@Injectable({ providedIn: 'root' })
export class SearchResultSelectionService {
  readonly followed = signal<SearchResultSelection[]>([]);

  /** Shown on the map alone until someone asks for all again. Isn't kept. */
  readonly only = signal<SearchResultSelection | null>(null);

  /** What the map shows. */
  readonly selections = computed(() => {
    const only = this.only();
    return only ? [only] : this.followed();
  });

  constructor(private clientStorage: ClientStorageService) {
    this.followed.set(this.getStored() ?? []);
  }

  addSelection(selection: SearchResultSelection) {
    this.showAll();
    if (this.isFollowed(selection)) return;
    this.save([...this.followed(), selection]);
  }

  /** Takes an animal off the map, also when it is followed and was shown alone. */
  removeSelection(animal: SearchResultSelection) {
    const only = this.only();
    if (only && isSameAnimal(only, animal)) this.showAll();
    this.unfollow(animal);
  }

  unfollow(animal: SearchResultSelection) {
    if (!this.isFollowed(animal)) return;
    this.save(this.followed().filter((other) => !isSameAnimal(other, animal)));
  }

  isFollowed(animal: SearchResultSelection): boolean {
    return this.followed().some((other) => isSameAnimal(other, animal));
  }

  showOnly(animal: SearchResultSelection) {
    this.only.set(animal);
  }

  showAll() {
    this.only.set(null);
  }

  hasIdenticalSelections(selections: SearchResultSelection[]): boolean {
    if (selections.length !== this.selections().length) return false;
    return selections.every((selection) =>
      this.selections().some((other) => isSameAnimal(other, selection)),
    );
  }

  private save(followed: SearchResultSelection[]) {
    this.clientStorage.set(ClientStorageKey.SEARCH_SELECTIONS, followed);
    this.followed.set(followed);
  }

  private getStored(): SearchResultSelection[] | null {
    const selections = this.clientStorage.get<StoredSearchResultSelection[]>(
      ClientStorageKey.SEARCH_SELECTIONS,
    );
    if (!selections) return null;

    return selections.flatMap(({ gbif_key, taxonKey, ...selection }) => {
      const key = taxonKey ?? gbif_key;
      return key ? [{ ...selection, taxonKey: key }] : [];
    });
  }
}

type StoredSearchResultSelection = Omit<SearchResultSelection, 'taxonKey'> & {
  taxonKey?: string;
  gbif_key?: string;
};
