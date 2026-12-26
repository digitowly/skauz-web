import { describe, beforeEach, afterEach, it, expect, vi } from 'vitest';
import { ClientStorageService } from '../../../../services/client-storage/client-storage.service';
import { SearchResultSelectionService } from './search-result-selection.service';
import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';

describe('SearchResultSelectionService', () => {
  let service: SearchResultSelectionService;

  const mockClientStorageService = {
    set: vi.fn(),
    get: vi.fn().mockReturnValue([]),
  };

  const mockSelection = {
    binomial_name: 'test',
    taxonKey: '123',
    id: 12,
    name: 'test-name',
    thumbnail: '',
  };

  const mockSelection2 = {
    binomial_name: 'test-2',
    taxonKey: '456',
    id: 45,
    name: 'test-2-name',
    thumbnail: '',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        SearchResultSelectionService,
        { provide: ClientStorageService, useValue: mockClientStorageService },
        provideZonelessChangeDetection(),
      ],
    });
    service = TestBed.inject(SearchResultSelectionService);
  });

  it('should add a selection', () => {
    service.addSelection(mockSelection);
    expect(service.selections()).toEqual([mockSelection]);
  });

  it('should not add a selection if it is already selected', () => {
    service.addSelection(mockSelection);
    service.addSelection(mockSelection);
    expect(service.selections()).toEqual([mockSelection]);
  });

  it('should remove the selection', () => {
    // setup selections
    service.addSelection(mockSelection);
    service.addSelection(mockSelection2);
    expect(service.selections()).toEqual([mockSelection, mockSelection2]);

    // remove
    service.removeSelection(mockSelection);
    expect(service.selections()).toEqual([mockSelection2]);
  });

  it('should check if two selections are equal', () => {
    service.addSelection(mockSelection);
    service.addSelection(mockSelection2);

    const result1 = service.hasIdenticalSelections([
      mockSelection,
      mockSelection2,
    ]);

    const result2 = service.hasIdenticalSelections([]);

    const result3 = service.hasIdenticalSelections([mockSelection]);

    expect(result1).toBeTruthy();
    expect(result2).toBeFalsy();
    expect(result3).toBeFalsy();
  });

  it('migrates persisted selections to the generic taxon key', () => {
    mockClientStorageService.get.mockReturnValueOnce([
      { ...mockSelection, taxonKey: undefined, gbif_key: '123' },
    ]);

    expect((service as any).getStored()).toEqual([mockSelection]);
  });

  it('shows a single animal without following it', () => {
    service.addSelection(mockSelection);
    mockClientStorageService.set.mockClear();

    service.showOnly(mockSelection2);
    expect(service.selections()).toEqual([mockSelection2]);
    expect(service.followed()).toEqual([mockSelection]);
    expect(service.isFollowed(mockSelection2)).toBe(false);
    expect(mockClientStorageService.set).not.toHaveBeenCalled();

    service.removeSelection(mockSelection2);
    expect(service.selections()).toEqual([mockSelection]);
  });

  it('takes a followed animal off the map while it is shown alone', () => {
    service.addSelection(mockSelection);
    service.addSelection(mockSelection2);
    service.showOnly(mockSelection);

    service.removeSelection({ ...mockSelection, id: 99 });

    expect(service.selections()).toEqual([mockSelection2]);
    expect(service.followed()).toEqual([mockSelection2]);
  });

  it('compares selections by their taxon, not by their id', () => {
    service.addSelection(mockSelection);

    expect(service.hasIdenticalSelections([{ ...mockSelection, id: 99 }])).toBe(
      true,
    );
    expect(
      service.hasIdenticalSelections([{ ...mockSelection, taxonKey: '9' }]),
    ).toBe(false);
  });

  it('shows all animals again once another one is added', () => {
    service.addSelection(mockSelection);
    service.showOnly(mockSelection);

    service.addSelection(mockSelection2);

    expect(service.selections()).toEqual([mockSelection, mockSelection2]);
  });

  it('knows a followed animal by its taxon, also under a new id', () => {
    service.addSelection(mockSelection);
    const imported = { ...mockSelection, id: 99 };
    expect(service.isFollowed(imported)).toBe(true);

    service.unfollow(imported);
    expect(service.followed()).toEqual([]);
  });
});
