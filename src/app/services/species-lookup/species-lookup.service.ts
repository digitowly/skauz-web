import { inject, Injectable, LOCALE_ID, signal } from '@angular/core';
import { environment } from '../../../environments/environment';
import {
  AnimalSearchApiResponse,
  AnimalSearchResult,
} from '../animal-search/animal-search.model';
import {
  ClientStorageKey,
  ClientStorageService,
} from '../client-storage/client-storage.service';

interface Answer {
  species: AnimalSearchResult | null;
  until: number;
}

const ONE_DAY = 24 * 60 * 60 * 1000;

/**
 * Finds the species of a sighting, which only holds a name. Scout limits
 * searches, and a collection can hold many species, so answers are kept for a day.
 */
@Injectable({ providedIn: 'root' })
export class SpeciesLookupService {
  private readonly language = inject(LOCALE_ID).startsWith('de') ? 'de' : 'en';
  private readonly storage = inject(ClientStorageService);
  private readonly answers = signal(this.stored());
  private readonly asked = new Set<string>();

  species(name: string): AnimalSearchResult | null {
    return this.answers()[this.key(name)]?.species ?? null;
  }

  async load(name: string): Promise<void> {
    const key = this.key(name);
    if (name.trim().length < 3 || this.asked.has(key)) return;
    this.asked.add(key);
    if (this.stored()[key]) return;
    try {
      const response = await fetch(
        `${environment.apiUrl}/species/search?q=${encodeURIComponent(name.trim())}&lang=${this.language}`,
      );
      if (!response.ok) throw new Error('Species search failed');
      const { data } = (await response.json()) as AnimalSearchApiResponse;
      const match = data.find((species) =>
        [species.binomial_name, species.name].some(
          (known) => this.key(known) === key,
        ),
      );
      this.answers.update((answers) => ({
        ...answers,
        [key]: {
          species: match ? toResult(match) : null,
          until: Date.now() + ONE_DAY,
        },
      }));
      this.storage.set(ClientStorageKey.SPECIES, this.answers());
    } catch {
      this.asked.delete(key);
    }
  }

  /** The names tell what somebody saw, so they go when that person signs out. */
  forget(): void {
    this.asked.clear();
    this.answers.set({});
    this.storage.remove(ClientStorageKey.SPECIES);
  }

  private stored(): Record<string, Answer> {
    const answers = this.storage.get<Record<string, Answer>>(
      ClientStorageKey.SPECIES,
    );
    return Object.fromEntries(
      Object.entries(answers ?? {}).filter(
        ([, answer]) => answer.until > Date.now(),
      ),
    );
  }

  private key(name: string): string {
    return `${this.language}:${name.trim().toLowerCase()}`;
  }
}

function toResult({
  gbif_key,
  ...species
}: AnimalSearchApiResponse['data'][number]): AnimalSearchResult {
  return { ...species, taxonKey: gbif_key };
}
