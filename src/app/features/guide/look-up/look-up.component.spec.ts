import { provideZonelessChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AnimalSearchService } from '../../../services/animal-search/animal-search.service';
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

  async function render(query: string | null = null) {
    search = {
      query: signal(''),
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
      ],
    });
    TestBed.overrideComponent(LookUpComponent, {
      set: { providers: [{ provide: AnimalSearchService, useValue: search }] },
    });
    fixture = TestBed.createComponent(LookUpComponent);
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

  it('keeps the search in the address', async () => {
    await render();
    const navigate = vi
      .spyOn(TestBed.inject(Router), 'navigate')
      .mockResolvedValue(true);
    const field = fixture.nativeElement.querySelector('input');
    field.value = 'mole ';
    field.dispatchEvent(new Event('input'));

    expect(navigate).toHaveBeenCalledWith(
      [],
      expect.objectContaining({ queryParams: { q: 'mole' }, replaceUrl: true }),
    );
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
