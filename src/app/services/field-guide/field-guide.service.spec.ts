import { LOCALE_ID, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FieldGuideService } from './field-guide.service';

describe('FieldGuideService', () => {
  const groups = [
    { id: 'owls', taxon_group: 'birds', species_count: 19 },
    { id: 'bats', taxon_group: 'mammals', species_count: 51 },
  ];
  let answer: () => Response;
  const fetchMock = vi.fn(async (_url: string) => answer());

  function createService() {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        { provide: LOCALE_ID, useValue: 'de' },
      ],
    });
    const service = TestBed.inject(FieldGuideService);
    TestBed.tick();
    return service;
  }

  beforeEach(() => {
    fetchMock.mockClear();
    answer = () =>
      Response.json({
        data: groups,
        pagination: { total_items: 1, total_pages: 1 },
      });
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('numbers the chapters through both halves', async () => {
    const service = createService();
    expect(service.chapterNumber('owls')).toBeNull();

    await vi.waitFor(() => expect(service.groups()).toEqual(groups));
    expect(service.chapterNumber('bats')).toBe(2);
    expect(service.chapterNumber('dragons')).toBeNull();
  });

  it('has no groups after a failure', async () => {
    answer = () => new Response(null, { status: 503 });
    const service = createService();
    await vi.waitFor(() =>
      expect(service.groupsResource.status()).toBe('error'),
    );
    expect(service.groups()).toEqual([]);
  });

  it('asks for the animals in the language of the app, and keeps them', async () => {
    const service = createService();
    fetchMock.mockClear();

    await service.chapter('owls').loadMore();
    await service.index('mammals').loadAll();
    const asked = fetchMock.mock.calls.map(([url]) => url.split('/species')[1]);
    expect(asked).toEqual([
      '?group=owls&lang=de&page=1&items_per_page=40',
      '?taxon_group=mammals&lang=de&page=1&items_per_page=200',
    ]);

    expect(service.chapter('owls').isComplete()).toBe(true);
    expect(service.chapter('owls')).toBe(service.chapter('owls'));
  });
});
