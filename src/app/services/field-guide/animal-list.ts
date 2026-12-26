import { computed, signal } from '@angular/core';
import {
  animalFromApi,
  AnimalSearchResult,
} from '../animal-search/animal-search.model';
import { AnimalListResponse } from './field-guide.model';

/** Animals from A to Z that load page by page and stay. */
export class AnimalList {
  private readonly pages = signal<AnimalSearchResult[][]>([]);
  private readonly pageCount = signal<number | null>(null);

  readonly animals = computed(() => this.pages().flat());
  readonly isComplete = computed(
    () => this.pages().length === this.pageCount(),
  );
  readonly isLoading = signal(false);
  readonly hasFailed = signal(false);

  constructor(
    private readonly fetchPage: (page: number) => Promise<AnimalListResponse>,
  ) {}

  loadMore(): Promise<void> {
    return this.load(async (next) => [await this.fetchPage(next)]);
  }

  /** The pages after the first come at the same time, and all of them appear at once. */
  loadAll(): Promise<void> {
    return this.load(async (next) => {
      const first = await this.fetchPage(next);
      const others = Array.from(
        { length: Math.max(first.pagination.total_pages - next, 0) },
        (_, index) => this.fetchPage(next + index + 1),
      );
      return [first, ...(await Promise.all(others))];
    });
  }

  private async load(
    fetchFrom: (next: number) => Promise<AnimalListResponse[]>,
  ): Promise<void> {
    if (this.isLoading() || this.isComplete()) return;
    this.isLoading.set(true);
    this.hasFailed.set(false);
    try {
      const responses = await fetchFrom(this.pages().length + 1);
      const loaded = responses.map(({ data }) => data.map(animalFromApi));
      this.pages.update((pages) => [...pages, ...loaded]);
      // An empty list has no pages, but was asked for.
      this.pageCount.set(Math.max(responses[0].pagination.total_pages, 1));
    } catch {
      this.hasFailed.set(true);
    } finally {
      this.isLoading.set(false);
    }
  }
}
