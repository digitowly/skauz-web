import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SpeciesLookupService } from './species-lookup.service';

const buzzard = {
  id: 450,
  binomial_name: 'Buteo buteo',
  thumbnail: 'https://images.example/buzzard.jpg',
};

describe('SpeciesLookupService', () => {
  const fetchMock = vi.fn();
  let service: SpeciesLookupService;

  const names = (call: number) =>
    new URL(fetchMock.mock.calls[call][0]).searchParams
      .get('names')
      ?.split(',');

  beforeEach(() => {
    vi.useFakeTimers();
    fetchMock.mockReset();
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({ data: [buzzard] }),
    });
    vi.stubGlobal('fetch', fetchMock);
    service = TestBed.inject(SpeciesLookupService);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('asks for a whole list with one request', async () => {
    service.load('Buteo buteo');
    service.load('Ardea cinerea');
    service.load('Buteo buteo');
    await vi.runAllTimersAsync();

    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock.mock.calls[0][0]).toContain('/species/thumbnails?');
    expect(names(0)).toEqual(['Buteo buteo', 'Ardea cinerea']);
    expect(service.species('Buteo buteo')).toEqual(buzzard);
    expect(service.species('Ardea cinerea')).toBeNull();
  });

  it('does not ask again for what it already asked', async () => {
    service.load('Buteo buteo');
    service.load('Ardea cinerea');
    await vi.runAllTimersAsync();
    service.load('Ardea cinerea');
    service.load('Strix aluco');
    await vi.runAllTimersAsync();

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(names(1)).toEqual(['Strix aluco']);
    expect(service.species('Buteo buteo')).toEqual(buzzard);
  });

  it('splits lists longer than Scout takes', async () => {
    for (let i = 0; i < 101; i++) service.load(`Avis ${i}`);
    await vi.runAllTimersAsync();

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(names(0)).toHaveLength(100);
    expect(names(1)).toEqual(['Avis 100']);
  });

  it('asks nothing for a sighting without a scientific name', async () => {
    service.load('');
    await vi.runAllTimersAsync();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('asks again after a failure', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false });
    service.load('Buteo buteo');
    await vi.runAllTimersAsync();
    expect(service.species('Buteo buteo')).toBeNull();

    service.load('Buteo buteo');
    await vi.runAllTimersAsync();
    expect(service.species('Buteo buteo')).toEqual(buzzard);
  });
});
