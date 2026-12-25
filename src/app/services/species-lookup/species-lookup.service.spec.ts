import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SpeciesLookupService } from './species-lookup.service';

const buzzard = {
  id: 450,
  name: 'Common buzzard',
  binomial_name: 'Buteo buteo',
  gbif_key: '2480537',
  thumbnail: 'https://images.example/buzzard.jpg',
};

describe('SpeciesLookupService', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    const stored = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => stored.set(key, value),
      removeItem: (key: string) => stored.delete(key),
    });
    fetchMock.mockReset();
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({ data: [buzzard] }),
    });
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('remembers an answer for a day, also after a reload', async () => {
    vi.useFakeTimers({ now: new Date('2026-12-25T12:00:00Z') });
    const reopen = () => {
      TestBed.resetTestingModule();
      return TestBed.inject(SpeciesLookupService);
    };
    await TestBed.inject(SpeciesLookupService).load('Buteo buteo');

    vi.setSystemTime(new Date('2026-12-26T11:59:00Z'));
    let service = reopen();
    expect(service.species('Buteo buteo')?.id).toBe(450);
    await service.load('Buteo buteo');
    expect(fetchMock).toHaveBeenCalledOnce();

    vi.setSystemTime(new Date('2026-12-26T12:01:00Z'));
    service = reopen();
    expect(service.species('Buteo buteo')).toBeNull();
    await service.load('Buteo buteo');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('finds a species by its scientific or common name, whatever the case', async () => {
    const service = TestBed.inject(SpeciesLookupService);
    await service.load('buteo buteo');
    await service.load('Common Buzzard');

    expect(service.species('Buteo buteo')?.taxonKey).toBe('2480537');
    expect(service.species('common buzzard')?.id).toBe(450);
    expect(fetchMock.mock.calls[0][0]).toContain('q=buteo%20buteo&lang=en');
  });

  it('asks only once per name', async () => {
    const service = TestBed.inject(SpeciesLookupService);
    await Promise.all([
      service.load('Buteo buteo'),
      service.load('Buteo buteo '),
    ]);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('does not take a species that only sounds similar', async () => {
    const service = TestBed.inject(SpeciesLookupService);
    await service.load('buzzard');
    expect(service.species('buzzard')).toBeNull();
  });

  it('skips names that are too short to search for', async () => {
    await TestBed.inject(SpeciesLookupService).load(' a ');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('asks again after a failure', async () => {
    const service = TestBed.inject(SpeciesLookupService);
    fetchMock.mockResolvedValueOnce({ ok: false });
    await service.load('Buteo buteo');
    expect(service.species('Buteo buteo')).toBeNull();

    await service.load('Buteo buteo');
    expect(service.species('Buteo buteo')?.id).toBe(450);
  });

  it('forgets everything on request', async () => {
    const service = TestBed.inject(SpeciesLookupService);
    await service.load('Buteo buteo');
    service.forget();

    expect(service.species('Buteo buteo')).toBeNull();
    expect(localStorage.getItem('SPECIES')).toBeNull();
    await service.load('Buteo buteo');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('searches German names in the German app', async () => {
    TestBed.configureTestingModule({
      providers: [{ provide: LOCALE_ID, useValue: 'de' }],
    });
    await TestBed.inject(SpeciesLookupService).load('Mäusebussard');
    expect(fetchMock.mock.calls[0][0]).toContain('lang=de');
  });
});
