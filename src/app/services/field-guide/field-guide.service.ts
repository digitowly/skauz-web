import { computed, inject, Injectable, resource } from '@angular/core';
import { environment } from '../../../environments/environment';
import { injectContentLanguage } from '../content-language';
import { AnimalList } from './animal-list';
import {
  AnimalGroup,
  AnimalKind,
  AnimalListResponse,
} from './field-guide.model';

const CHAPTER_PAGE = 40;
/** The most Scout gives at once. */
const INDEX_PAGE = 200;

/** The chapters of the field guide and the animals in them. Everything loads once and stays until the app closes. */
@Injectable({ providedIn: 'root' })
export class FieldGuideService {
  private readonly language = injectContentLanguage();
  private readonly lists = new Map<string, AnimalList>();

  readonly groupsResource = resource({
    loader: async ({ abortSignal }) =>
      (await this.get<{ data: AnimalGroup[] }>('/species/groups', abortSignal))
        .data,
  });
  readonly groups = computed(() =>
    this.groupsResource.hasValue() ? this.groupsResource.value() : [],
  );

  chapter(group: string): AnimalList {
    return this.list({ group }, CHAPTER_PAGE);
  }

  index(kind: AnimalKind): AnimalList {
    return this.list({ taxon_group: kind }, INDEX_PAGE);
  }

  /** The number of a chapter counts through both halves of the book. */
  chapterNumber(group: string): number | null {
    const index = this.groups().findIndex(({ id }) => id === group);
    return index < 0 ? null : index + 1;
  }

  private list(filter: Record<string, string>, pageSize: number): AnimalList {
    const key = JSON.stringify(filter);
    const known = this.lists.get(key);
    if (known) return known;

    const list = new AnimalList((page) => {
      const query = new URLSearchParams({
        ...filter,
        lang: this.language,
        page: `${page}`,
        items_per_page: `${pageSize}`,
      });
      return this.get<AnimalListResponse>(`/species?${query}`);
    });
    this.lists.set(key, list);
    return list;
  }

  private async get<T>(path: string, signal?: AbortSignal): Promise<T> {
    const response = await fetch(`${environment.apiUrl}${path}`, { signal });
    if (!response.ok) throw new Error('Field guide failed');
    return (await response.json()) as T;
  }
}
