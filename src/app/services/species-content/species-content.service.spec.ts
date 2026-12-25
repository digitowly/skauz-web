import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SpeciesContentService } from './species-content.service';
import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { environment } from '../../../environments/environment';

describe('SpeciesContentService', () => {
  let service: SpeciesContentService;

  const owl = { id: 492, binomial_name: 'Strix aluco' };
  const profile = {
    species_id: 492,
    binomial_name: 'Strix aluco',
    description: null,
    header_image: null,
  };

  function answer(body: unknown, ok = true) {
    vi.mocked(fetch).mockResolvedValue({
      ok,
      json: async () => body,
    } as Response);
  }

  async function settle() {
    TestBed.tick();
    await new Promise((resolve) => setTimeout(resolve));
    TestBed.tick();
  }

  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
    vi.spyOn(console, 'error').mockImplementation(() => {});
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection()],
    });
    service = TestBed.inject(SpeciesContentService);
  });

  it('requests nothing before a species is chosen', async () => {
    await settle();

    expect(fetch).not.toHaveBeenCalled();
    expect(service.profileResource.isLoading()).toBe(false);
  });

  it('loads the profile from Scout', async () => {
    answer(profile);

    service.loadProfile(owl);
    TestBed.tick();
    expect(service.profileResource.isLoading()).toBe(true);
    await settle();

    expect(fetch).toHaveBeenCalledWith(
      `${environment.scoutUrl}/species/492/profile?lang=de`,
      expect.any(Object),
    );
    expect(service.profileResource.value()).toEqual(profile);
    expect(service.profileResource.isLoading()).toBe(false);
  });

  it('has no profile when Scout answers with an error', async () => {
    answer({ error: 'service unavailable' }, false);

    service.loadProfile(owl);
    await settle();

    expect(service.profileResource.value()).toBeNull();
  });

  it('has no profile when the network fails', async () => {
    vi.mocked(fetch).mockRejectedValue(new Error('Network error'));

    service.loadProfile(owl);
    await settle();

    expect(service.profileResource.value()).toBeNull();
    expect(service.profileResource.error()).toBeUndefined();
  });

  it('ignores the profile of another species', async () => {
    answer({ ...profile, binomial_name: 'Vulpes vulpes' });

    service.loadProfile(owl);
    await settle();

    expect(service.profileResource.value()).toBeNull();
  });

  it('tries again when a species without a profile is reopened', async () => {
    answer({ error: 'service unavailable' }, false);
    service.loadProfile(owl);
    await settle();

    answer(profile);
    service.loadProfile(owl);
    await settle();

    expect(service.profileResource.value()).toEqual(profile);
  });

  it('keeps a loaded profile when the species is reopened', async () => {
    answer(profile);
    service.loadProfile(owl);
    await settle();

    service.loadProfile({ ...owl });
    await settle();

    expect(service.profileResource.value()).toEqual(profile);
  });
});
