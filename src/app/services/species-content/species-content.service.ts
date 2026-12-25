import { Injectable, signal, resource } from '@angular/core';
import { environment } from '../../../environments/environment';
import { AnimalSearchResult } from '../animal-search/animal-search.model';
import { SpeciesProfile } from './species-content.model';

type Species = Pick<AnimalSearchResult, 'id' | 'binomial_name'>;

@Injectable({ providedIn: 'root' })
export class SpeciesContentService {
  private readonly species = signal<Species | undefined>(undefined);
  private readonly language = signal('de');

  readonly profileResource = resource({
    params: () => {
      const species = this.species();
      return species && { species, language: this.language() };
    },
    loader: ({ params, abortSignal }) =>
      this.fetchProfile(params.species, params.language, abortSignal),
  });

  loadProfile(species: Species) {
    if (this.species()?.id === species.id && !this.profileResource.value()) {
      this.profileResource.reload();
    }
    this.species.set(species);
  }

  private async fetchProfile(
    species: Species,
    language: string,
    signal: AbortSignal,
  ): Promise<SpeciesProfile | null> {
    try {
      const response = await fetch(
        `${environment.scoutUrl}/species/${species.id}/profile?lang=${language}`,
        { signal },
      );
      if (!response.ok) throw new Error('Species profile failed');
      const profile = (await response.json()) as SpeciesProfile;
      // Saved species can hold an id that has since been given to another species.
      return profile.binomial_name === species.binomial_name ? profile : null;
    } catch (error) {
      if (!signal.aborted) console.error(error);
      return null;
    }
  }
}
