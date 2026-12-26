import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LOCALE_ID, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { SpeciesContentService } from './species-content.service';

describe('SpeciesContentService', () => {
  const owl = {
    id: 492,
    name: 'Tawny owl',
    binomial_name: 'Strix aluco',
    taxonKey: '2497513',
    thumbnail: '',
  };
  const profile = { species_id: 492, binomial_name: 'Strix aluco' };
  const { taxonKey: gbif_key, ...named } = owl;
  const found = { ...named, gbif_key };
  let animals: unknown[];
  let profileAnswer: { status: number; body: unknown };

  function create(locale = 'en-US') {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        { provide: LOCALE_ID, useValue: locale },
      ],
    });
    return TestBed.inject(SpeciesContentService);
  }

  async function settle() {
    TestBed.tick();
    await new Promise((resolve) => setTimeout(resolve));
    TestBed.tick();
  }

  const profileRequests = () =>
    vi
      .mocked(fetch)
      .mock.calls.map(([url]) => String(url))
      .filter((url) => url.includes('/profile'));

  beforeEach(() => {
    animals = [found];
    profileAnswer = { status: 200, body: profile };
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        const { status, body } = String(url).includes('/profile')
          ? profileAnswer
          : { status: 200, body: { data: animals } };
        return { ok: status < 400, status, json: async () => body };
      }),
    );
  });

  afterEach(() => vi.unstubAllGlobals());

  it('requests nothing before an animal is opened', async () => {
    const service = create();
    await settle();

    expect(fetch).not.toHaveBeenCalled();
    expect(service.entryResource.isLoading()).toBe(false);
  });

  it.each([
    ['en-US', 'en'],
    ['de', 'de'],
  ])('opens an animal by its scientific name in %s', async (locale, lang) => {
    const service = create(locale);
    service.open('strix aluco');
    await settle();

    expect(profileRequests()).toEqual([
      `${environment.apiUrl}/species/492/profile?lang=${lang}`,
    ]);
    expect(service.entryResource.value()).toEqual({ animal: owl, profile });
  });

  it('has no entry when only other animals are found', async () => {
    animals = [{ ...found, binomial_name: 'Strix uralensis' }];
    const service = create();
    service.open('strix aluco');
    await settle();

    expect(service.entryResource.value()).toBeNull();
    expect(profileRequests()).toEqual([]);
  });

  it('has no entry when the guide has no page for the animal', async () => {
    profileAnswer = { status: 404, body: {} };
    const service = create();
    service.open('strix aluco');
    await settle();

    expect(service.entryResource.value()).toBeNull();
  });

  it('fails when Scout answers with an error, and can try again', async () => {
    profileAnswer = { status: 503, body: {} };
    const service = create();
    service.open('strix aluco');
    await settle();
    expect(service.entryResource.status()).toBe('error');

    profileAnswer = { status: 200, body: profile };
    service.entryResource.reload();
    await settle();
    expect(service.entryResource.value()).toEqual({ animal: owl, profile });
  });

  it('asks again when a page without an entry is opened again', async () => {
    profileAnswer = { status: 503, body: {} };
    const service = create();
    service.open('strix aluco');
    await settle();

    profileAnswer = { status: 200, body: profile };
    service.open('Strix aluco');
    await settle();
    expect(service.entryResource.value()).toEqual({ animal: owl, profile });

    service.open('strix aluco');
    await settle();
    expect(profileRequests()).toHaveLength(2);
  });

  it('keeps the animals that were opened before', async () => {
    const service = create();
    service.open('strix aluco');
    await settle();
    service.open('talpa europaea');
    await settle();
    service.open('Strix aluco');
    await settle();

    expect(profileRequests()).toHaveLength(1);
    expect(service.entryResource.value()?.animal).toEqual(owl);
  });
});
