import { describe, expect, it, vi } from 'vitest';
import { AnimalList } from './animal-list';
import { AnimalListResponse } from './field-guide.model';

describe('AnimalList', () => {
  const page = (number: number, total_pages: number) =>
    ({
      data: [{ id: number, gbif_key: `${number}` }],
      pagination: { total_items: total_pages, total_pages },
    }) as AnimalListResponse;
  const ids = (list: AnimalList) => list.animals().map(({ id }) => id);

  it('loads one page after the other until the end', async () => {
    const fetchPage = vi.fn(async (number: number) => page(number, 2));
    const list = new AnimalList(fetchPage);
    expect(list.isComplete()).toBe(false);

    await list.loadMore();
    expect(ids(list)).toEqual([1]);
    expect(list.isComplete()).toBe(false);

    await list.loadMore();
    await list.loadMore();
    expect(ids(list)).toEqual([1, 2]);
    expect(list.animals()[1].taxonKey).toBe('2');
    expect(list.isComplete()).toBe(true);
    expect(fetchPage).toHaveBeenCalledTimes(2);
  });

  it('loads everything in order, and only once', async () => {
    const fetchPage = vi.fn(async (number: number) => page(number, 3));
    const list = new AnimalList(fetchPage);

    await Promise.all([list.loadAll(), list.loadAll()]);
    expect(ids(list)).toEqual([1, 2, 3]);
    await list.loadAll();
    expect(fetchPage).toHaveBeenCalledTimes(3);
  });

  it('goes on where it was after a failure', async () => {
    const fetchPage = vi
      .fn()
      .mockResolvedValueOnce(page(1, 2))
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(page(2, 2));
    const list = new AnimalList(fetchPage);
    await list.loadMore();

    await list.loadMore();
    expect(list.hasFailed()).toBe(true);
    expect(list.isLoading()).toBe(false);
    expect(ids(list)).toEqual([1]);

    await list.loadMore();
    expect(list.hasFailed()).toBe(false);
    expect(ids(list)).toEqual([1, 2]);
  });

  it('knows when there is nothing', async () => {
    const list = new AnimalList(async () => ({
      data: [],
      pagination: { total_items: 0, total_pages: 0 },
    }));
    await list.loadMore();
    expect(list.isComplete()).toBe(true);
  });
});
