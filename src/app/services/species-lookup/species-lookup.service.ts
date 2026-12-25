import { Injectable, signal } from '@angular/core';
import { environment } from '../../../environments/environment';

export interface KnownSpecies {
  id: number;
  binomial_name: string;
  /** Empty when there is no photo. */
  thumbnail: string;
}

/** The most names Scout takes in one request. */
const MAX_NAMES = 100;

/**
 * Finds the species of sightings by their scientific names. A list asks for
 * each of its rows, so everything asked for at the same moment goes out as one request.
 */
@Injectable({ providedIn: 'root' })
export class SpeciesLookupService {
  private readonly found = signal<Record<string, KnownSpecies>>({});
  private readonly asked = new Set<string>();
  private waiting: string[] = [];

  species(name: string): KnownSpecies | null {
    return this.found()[name] ?? null;
  }

  load(name: string): void {
    if (!name || this.asked.has(name)) return;
    this.asked.add(name);
    if (!this.waiting.length) setTimeout(() => this.requestWaiting());
    this.waiting.push(name);
  }

  private requestWaiting(): void {
    const names = this.waiting;
    this.waiting = [];
    for (let start = 0; start < names.length; start += MAX_NAMES) {
      void this.request(names.slice(start, start + MAX_NAMES));
    }
  }

  private async request(names: string[]): Promise<void> {
    try {
      const query = new URLSearchParams({ names: names.join(',') });
      const response = await fetch(
        `${environment.apiUrl}/species/thumbnails?${query}`,
      );
      if (!response.ok) throw new Error('Species thumbnails failed');
      const { data } = (await response.json()) as { data: KnownSpecies[] };
      this.found.update((found) => ({
        ...found,
        ...Object.fromEntries(
          data.map((species) => [species.binomial_name, species]),
        ),
      }));
    } catch {
      names.forEach((name) => this.asked.delete(name));
    }
  }
}
