import { provideZonelessChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GuideSearchService } from './guide-search.service';
import { FieldGuideService } from '../../../services/field-guide/field-guide.service';
import { FieldGuideComponent } from './field-guide.component';

describe('FieldGuideComponent', () => {
  const owl = {
    id: 492,
    name: 'Tawny owl',
    binomial_name: 'Strix aluco',
    taxonKey: '2497513',
    thumbnail: '',
  };
  let fixture: ComponentFixture<FieldGuideComponent>;
  let search: any;
  let index: any;
  let groups: any;

  const allGroups = [
    { id: 'owls', taxon_group: 'birds', species_count: 19 },
    { id: 'woodpeckers', taxon_group: 'birds', species_count: 13 },
    { id: 'dragons', taxon_group: 'birds', species_count: 1 },
    { id: 'bats', taxon_group: 'mammals', species_count: 51 },
  ];

  async function render(
    query: string | null = null,
    kept = '',
    { view, kind }: { view?: string; kind?: string } = {},
    status = 'resolved',
    state = {},
  ) {
    index = {
      animals: signal([{ ...owl, letter: 'T' }]),
      hasFailed: signal(false),
      loadAll: vi.fn(async () => {}),
    };
    groups = { status: signal(status), reload: vi.fn() };
    search = {
      query: signal(kept),
      debouncedQuery: signal(kept),
      isLoading: signal(false),
      isNotAvailable: signal(false),
      resource: { value: signal<{ data: unknown[] } | undefined>(undefined) },
      searchAnimals: vi.fn((name: string) => search.query.set(name)),
    };
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: { get: () => query } } },
        },
        { provide: GuideSearchService, useValue: search },
        {
          provide: FieldGuideService,
          useValue: {
            groups: signal(status === 'resolved' ? allGroups : []),
            groupsResource: groups,
            index: vi.fn(() => index),
            chapterNumber: () => 1,
          },
        },
      ],
    });
    Object.assign(TestBed.inject(Router), {
      currentNavigation: signal({ extras: { state } }),
    });
    fixture = TestBed.createComponent(FieldGuideComponent);
    fixture.componentRef.setInput('view', view);
    fixture.componentRef.setInput('kind', kind);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
  }

  const links = (parent: string) =>
    [...fixture.nativeElement.querySelectorAll(`${parent} a`)].map(
      (link: HTMLElement) => link.getAttribute('href'),
    );
  const text = () => fixture.nativeElement.textContent;

  beforeEach(() => TestBed.resetTestingModule());

  it('opens with the chapters of the birds', async () => {
    await render();
    expect(text()).toContain('of Europe, in 32 entries');
    expect(links('chapter-row')).toEqual([
      '/discover/guide/owls',
      '/discover/guide/woodpeckers',
    ]);
    expect(index.loadAll).not.toHaveBeenCalled();
  });

  it('shows the mammals from A to Z', async () => {
    await render(null, '', { view: 'index', kind: 'mammals' });
    expect(TestBed.inject(FieldGuideService).index).toHaveBeenCalledWith(
      'mammals',
    );
    expect(index.loadAll).toHaveBeenCalled();
    expect(text()).toContain('Mammals of Europe, A to Z');
    expect(links('animal-index')).toEqual(['/discover/animal/strix-aluco']);
  });

  it('keeps the page and the half of the book in the address', async () => {
    await render('owl');
    const navigate = vi
      .spyOn(TestBed.inject(Router), 'navigate')
      .mockResolvedValue(true);
    const asked = () => navigate.mock.lastCall?.[1]?.queryParams;

    fixture.nativeElement.querySelectorAll('.views button')[1].click();
    expect(asked()).toEqual({ view: 'index', q: null });
    expect(search.query()).toBe('');
    await fixture.whenStable();

    const [birds, mammals] =
      fixture.nativeElement.querySelectorAll('.kinds button');
    mammals.click();
    expect(asked()).toEqual({ kind: 'mammals' });
    birds.click();
    expect(asked()).toEqual({ kind: null });
  });

  it('can load the chapters or the index again after a failure', async () => {
    await render(null, '', {}, 'error');
    fixture.nativeElement.querySelector('[role="alert"] button').click();
    expect(groups.reload).toHaveBeenCalled();

    TestBed.resetTestingModule();
    await render(null, '', { view: 'index' });
    index.hasFailed.set(true);
    await fixture.whenStable();
    index.loadAll.mockClear();
    fixture.nativeElement.querySelector('[role="alert"] button').click();
    expect(index.loadAll).toHaveBeenCalled();
  });

  it('finds chapters too', async () => {
    await render('wood');
    search.resource.value.set({ data: [] });
    await fixture.whenStable();
    expect(links('chapter-row')).toEqual(['/discover/guide/woodpeckers']);
    expect(text()).not.toContain('No entry for');
  });

  it('asks for at least three letters', async () => {
    await render('ow');
    expect(text()).toContain('at least three letters');
  });

  it('takes up the search of the address and leads to the page', async () => {
    await render('owl');
    search.resource.value.set({ data: [owl] });
    await fixture.whenStable();

    expect(search.searchAnimals).toHaveBeenCalledWith('owl');
    const entry = fixture.nativeElement.querySelector('animal-row a');
    expect(entry.textContent).toContain('Strix aluco');
    expect(entry.getAttribute('href')).toBe('/discover/animal/strix-aluco');
  });

  it('keeps the search in the address once typing pauses', async () => {
    await render();
    const navigate = vi
      .spyOn(TestBed.inject(Router), 'navigate')
      .mockResolvedValue(true);
    const field = fixture.nativeElement.querySelector('input');
    field.value = 'mole';
    field.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(search.searchAnimals).toHaveBeenCalledWith('mole');
    expect(navigate).not.toHaveBeenCalled();

    search.debouncedQuery.set('mole');
    await fixture.whenStable();
    expect(navigate).toHaveBeenCalledExactlyOnceWith(
      [],
      expect.objectContaining({ queryParams: { q: 'mole' }, replaceUrl: true }),
    );
  });

  it('keeps the results on the way back from an animal', async () => {
    await render('owl', 'owl');
    expect(search.searchAnimals).not.toHaveBeenCalled();
  });

  it('starts anew when it is opened without a search', async () => {
    await render(null, 'owl');
    expect(search.searchAnimals).toHaveBeenCalledWith('');
  });

  it('only opens the keyboard for someone who wants to look up', async () => {
    const hasFocus = () =>
      document.activeElement === fixture.nativeElement.querySelector('input');
    await render();
    expect(hasFocus()).toBe(false);

    TestBed.resetTestingModule();
    await render(null, '', {}, 'resolved', { lookUp: true });
    expect(hasFocus()).toBe(true);
  });

  it('says when it is still looking or found nothing', async () => {
    await render('xyz');
    search.isLoading.set(true);
    await fixture.whenStable();
    expect(text()).toContain('Looking it up…');

    search.isLoading.set(false);
    search.resource.value.set({ data: [] });
    await fixture.whenStable();
    expect(text()).toContain('No entry for “xyz”');
  });

  it('can try again after a failure', async () => {
    await render('owl');
    search.isNotAvailable.set(true);
    await fixture.whenStable();
    search.searchAnimals.mockClear();

    fixture.nativeElement.querySelector('[role="alert"] button').click();
    expect(search.searchAnimals).toHaveBeenCalledWith('owl');
  });
});
