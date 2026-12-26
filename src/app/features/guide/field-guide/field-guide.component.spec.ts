import { provideZonelessChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GuideSearchService } from './guide-search.service';
import { LookUpComponent } from './look-up.component';

describe('LookUpComponent', () => {
  const owl = {
    id: 492,
    name: 'Tawny owl',
    binomial_name: 'Strix aluco',
    taxonKey: '2497513',
    thumbnail: '',
  };
  let fixture: ComponentFixture<LookUpComponent>;
  let search: any;

  async function render(query: string | null = null, kept = '') {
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
      ],
    });
    fixture = TestBed.createComponent(LookUpComponent);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
  }

  const text = () => fixture.nativeElement.textContent;

  beforeEach(() => TestBed.resetTestingModule());

  it('asks for at least three letters', async () => {
    await render();
    expect(text()).toContain('at least three letters');
  });

  it('takes up the search of the address and leads to the page', async () => {
    await render('owl');
    search.resource.value.set({ data: [owl] });
    await fixture.whenStable();

    expect(search.searchAnimals).toHaveBeenCalledWith('owl');
    const entry = fixture.nativeElement.querySelector('li a');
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

  it('only opens the keyboard for a new search', async () => {
    const hasFocus = () =>
      document.activeElement === fixture.nativeElement.querySelector('input');
    await render('owl');
    expect(hasFocus()).toBe(false);

    TestBed.resetTestingModule();
    await render();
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
