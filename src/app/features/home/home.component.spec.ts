import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { Occurrence } from '../../services/occurrence/occurrence.model';
import { UserOccurrencesService } from '../../services/occurrence/user-occurrences/user-occurrences.service';
import { UserProfileService } from '../../services/user/user-data/user-profile.service';
import { HomeComponent } from './home.component';

describe('HomeComponent', () => {
  const profile = signal<{ user: { nickname: string } } | null>(null);
  const occurrences = signal<Occurrence[]>([]);

  const sighting = (id: string, day: number) =>
    ({
      id,
      submitted_name: `Animal ${day}`,
      quantity: 1,
      observed_at: `2026-11-0${day}T08:00:00Z`,
    }) as unknown as Occurrence;

  async function render(): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(HomeComponent);
    await fixture.whenStable();
    return fixture.nativeElement;
  }

  beforeEach(() => {
    profile.set(null);
    occurrences.set([]);
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        {
          provide: UserProfileService,
          useValue: {
            profileResource: { hasValue: () => true, value: profile },
          },
        },
        {
          provide: UserOccurrencesService,
          useValue: { resource: { hasValue: () => true, value: occurrences } },
        },
      ],
    });
  });

  it('welcomes someone who is signed out, without sightings', async () => {
    occurrences.set([sighting('a', 1)]);
    const page = await render();

    expect(page.textContent).toContain('Welcome to Skauz');
    expect(page.querySelector('.last')).toBeNull();
  });

  it('leads to the field guide', async () => {
    const page = await render();
    for (const way of ['.look-up', '.browse']) {
      expect(page.querySelector(way)?.getAttribute('href')).toBe(
        '/discover/guide',
      );
    }
  });

  it('leaves out the last sightings when there are none', async () => {
    profile.set({ user: { nickname: 'Alex' } });
    const page = await render();

    expect(page.textContent).toContain('Hello, Alex');
    expect(page.querySelector('.last')).toBeNull();
  });

  it('shows the three newest sightings and leads to all of them', async () => {
    profile.set({ user: { nickname: 'Alex' } });
    occurrences.set([1, 2, 3, 4].map((day) => sighting(`${day}`, day)));
    const page = await render();

    const names = [...page.querySelectorAll('sighting-list li')].map(
      (row) => row.textContent?.match(/Animal \d/)?.[0],
    );
    expect(names).toEqual(['Animal 4', 'Animal 3', 'Animal 2']);
    const all = page.querySelector('.last header a');
    expect(all?.textContent).toContain('See all');
    expect(all?.getAttribute('href')).toBe('/sightings');
  });

  it('needs no way to all sightings when they are all there', async () => {
    profile.set({ user: { nickname: 'Alex' } });
    occurrences.set([sighting('1', 1)]);
    const page = await render();

    expect(page.querySelectorAll('sighting-list li')).toHaveLength(1);
    expect(page.querySelector('.last header a')).toBeNull();
  });
});
