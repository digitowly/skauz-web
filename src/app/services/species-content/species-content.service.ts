import { inject, Injectable, resource, signal } from '@angular/core';
import { environment } from '../../../environments/environment';
import { AnimalSearchService } from '../animal-search/animal-search.service';
import { AnimalSearchResult } from '../animal-search/animal-search.model';
import { injectContentLanguage } from '../content-language';
import { SpeciesProfile } from './species-content.model';

export interface GuideEntry {
  animal: AnimalSearchResult;
  profile: SpeciesProfile;
}

@Injectable({ providedIn: 'root' })
export class SpeciesContentService {
  private readonly search = inject(AnimalSearchService);
  private readonly language = injectContentLanguage();
  private readonly entries = new Map<string, GuideEntry>();
  private readonly scientificName = signal<string | undefined>(undefined);

  /** Null when the guide has no such animal. */
  readonly entryResource = resource({
    params: () => this.scientificName(),
    loader: ({ params, abortSignal }) => this.load(params, abortSignal),
  });

  /** Animals are opened by their scientific name, because their ids change when the species are imported again. */
  open(scientificName: string) {
    const name = scientificName.toLowerCase();
    if (name !== this.scientificName()) this.scientificName.set(name);
    else if (!this.entryResource.isLoading() && !this.hasEntry())
      this.entryResource.reload();
  }

  private hasEntry() {
    return this.entryResource.hasValue() && !!this.entryResource.value();
  }

  private async load(
    name: string,
    signal: AbortSignal,
  ): Promise<GuideEntry | null> {
    const known = this.entries.get(name);
    if (known) return known;

    const animal = (await this.search.find(name, signal)).find(
      ({ binomial_name }) => binomial_name.toLowerCase() === name,
    );
    if (!animal) return null;

    const response = await fetch(
      `${environment.apiUrl}/species/${animal.id}/profile?lang=${this.language}`,
      { signal },
    );
    if (response.status === 404) return null;
    if (!response.ok) throw new Error('Species profile failed');
    const entry = {
      animal,
      profile: (await response.json()) as SpeciesProfile,
    };
    this.entries.set(name, entry);
    return entry;
  }
}
