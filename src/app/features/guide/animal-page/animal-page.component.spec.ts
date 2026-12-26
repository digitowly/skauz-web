import { provideZonelessChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Occurrence } from '../../../services/occurrence/occurrence.model';
import { UserOccurrencesService } from '../../../services/occurrence/user-occurrences/user-occurrences.service';
import { FieldGuideService } from '../../../services/field-guide/field-guide.service';
import { SpeciesContentService } from '../../../services/species-content/species-content.service';
import { ModalService } from '../../../services/modal/modal.service';
import { UserProfileService } from '../../../services/user/user-data/user-profile.service';
import { SearchResultSelectionService } from '../../search/services/search-result-selection/search-result-selection.service';
import { AnimalPageComponent } from './animal-page.component';

describe('AnimalPageComponent', () => {
  const animal = {
    id: 492,
    name: 'Tawny owl',
    binomial_name: 'Strix aluco',
    taxonKey: '2497513',
    thumbnail: '',
  };
  const photo = (id: number) => ({
    id,
    url: `https://photos.example/${id}.jpg`,
    photographer: `Person ${id}`,
    license: 'CC BY 4.0',
    license_url: 'https://license.example',
    source_url: 'https://source.example',
    origin: 'Wikimedia Commons',
  });
  const profile = (values: object = {}) => ({
    species_id: 492,
    name: 'Tawny owl',
    binomial_name: 'Strix aluco',
    taxonomy: { class: 'Aves', order: 'Strigiformes', family: 'Strigidae' },
    conservation_status: 'LC',
    description: {
      paragraphs: ['First.', 'Second.'],
      license: 'CC BY-SA 4.0',
      sources: [{ name: 'wikipedia', url: 'https://text.example' }],
    },
    header_image: photo(1),
    gallery: [2, 3, 4, 5, 6].map(photo),
    size: { length_cm: { min: 38, max: 38 }, wingspan_cm: null, mass_g: 496 },
    ecology: {
      habitats: ['forest'],
      activity_times: ['nocturnal'],
      migration: 'resident',
      hibernation_or_torpor: null,
      vocal_peak_months: [1, 8, 9, 10, 11, 12],
    },
    credits: [
      { dataset: 'avonet', license: 'CC-BY-4.0', citation: 'Tobias (2022) A' },
    ],
    ...values,
  });

  const entry = signal<object | null | undefined>(undefined);
  const status = signal('loading');
  const chapterNumber = vi.fn((): number | null => 1);
  const user = signal<object | null>(null);
  const occurrences = signal<Occurrence[]>([]);
  const open = vi.fn();
  const reload = vi.fn();
  let fixture: ComponentFixture<AnimalPageComponent>;
  let page: HTMLElement;

  async function render(values?: object | null) {
    if (values !== undefined) {
      entry.set(values && { animal, profile: profile(values) });
      status.set('resolved');
    }
    fixture = TestBed.createComponent(AnimalPageComponent);
    fixture.componentRef.setInput('animal', 'strix-aluco');
    page = fixture.nativeElement;
    await fixture.whenStable();
  }

  const button = (name: string) =>
    [...page.querySelectorAll('button')].find(
      (element) =>
        element.getAttribute('aria-label') === name ||
        element.textContent?.includes(name),
    )!;
  const sectionTitles = () =>
    [...page.querySelectorAll('section h2 span:last-child')].map(
      ({ textContent }) => textContent,
    );

  beforeEach(() => {
    entry.set(undefined);
    status.set('loading');
    user.set(null);
    occurrences.set([]);
    open.mockReset();
    chapterNumber.mockReturnValue(1);
    reload.mockReset();
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        {
          provide: SpeciesContentService,
          useValue: {
            open,
            entryResource: {
              status,
              reload,
              value: entry,
              hasValue: () => entry() !== undefined,
            },
          },
        },
        {
          provide: FieldGuideService,
          useValue: { chapterNumber },
        },
        {
          provide: UserProfileService,
          useValue: {
            profileResource: {
              value: user,
              hasValue: () => !!user(),
              status: signal('resolved'),
              reload: vi.fn(),
            },
          },
        },
        {
          provide: UserOccurrencesService,
          useValue: {
            resource: {
              value: occurrences,
              hasValue: () => true,
              reload: vi.fn(),
            },
          },
        },
      ],
    });
  });

  it('opens the animal of the address', async () => {
    await render();
    expect(open).toHaveBeenCalledWith('strix aluco');
    expect(page.textContent).toContain('Opening the page…');
  });

  it('says when the guide has no such animal', async () => {
    await render(null);
    expect(page.textContent).toContain('no entry for this animal');
  });

  it('can try again after a failure', async () => {
    status.set('error');
    await render();
    button('Try again').click();
    expect(reload).toHaveBeenCalledOnce();
  });

  it('leads to its chapter', async () => {
    await render({ group: 'owls' });
    const chapter = page.querySelector('.chapter');
    expect(chapter?.textContent).toContain('Chapter 1 · Owls & night birds');
    expect(chapter?.getAttribute('href')).toBe('/discover/guide/owls');
  });

  it('names its chapter before its number is known', async () => {
    chapterNumber.mockReturnValue(null);
    await render({ group: 'owls' });
    expect(page.querySelector('.chapter')?.textContent?.trim()).toBe(
      'Owls & night birds',
    );
  });

  it('needs no chapter', async () => {
    await render({ group: null });
    expect(page.querySelector('.chapter')).toBeNull();
  });

  it('shows everything that is known', async () => {
    await render({});

    expect(page.querySelector('h1')?.textContent).toBe('Tawny owl');
    expect(page.querySelector('.classification')?.textContent).toBe(
      'Bird · Strigidae · Least concern',
    );
    expect(sectionTitles()).toEqual([
      'Voice',
      'Habitat',
      'Day and year',
      'Size',
    ]);
    expect(page.querySelector('.contents')).not.toBeNull();
    expect(page.querySelectorAll('.prints button')).toHaveLength(3);
    expect(page.querySelector('.more')?.textContent).toBe('+2');
    expect(button('Open photo 2 of 6')).toBeDefined();
    expect(page.querySelectorAll('.sources ol li')).toHaveLength(6);
    expect(page.querySelector('.sources')?.textContent).toContain(
      'Tobias (2022), CC BY 4.0',
    );
  });

  it('leaves out what is not known', async () => {
    await render({
      description: null,
      header_image: null,
      gallery: [],
      size: { length_cm: null, wingspan_cm: null, mass_g: null },
      ecology: {
        habitats: [],
        activity_times: [],
        migration: null,
        hibernation_or_torpor: null,
        vocal_peak_months: [],
      },
    });

    expect(page.querySelector('.picture app-illustration')).not.toBeNull();
    expect(page.querySelector('.text')).toBeNull();
    expect(page.querySelector('.prints')).toBeNull();
    expect(page.querySelector('.contents')).toBeNull();
    expect(sectionTitles()).toEqual([]);
    expect(page.querySelector('.sources')?.textContent).toContain(
      'Illustration by Skauz',
    );
    expect(page.querySelector('.sources')?.textContent).not.toContain('Facts');
  });

  it('shows the emblem when the photo cannot be loaded', async () => {
    await render({ gallery: [] });
    page.querySelector('.photo img')!.dispatchEvent(new Event('error'));
    await fixture.whenStable();

    expect(page.querySelector('.picture app-illustration')).not.toBeNull();
  });

  it('tells who took the photo', async () => {
    await render({});
    expect(page.querySelector('.credit')?.textContent).not.toContain('Person');

    button('Who took this photo?').click();
    await fixture.whenStable();
    const credit = page.querySelector('.credit');
    expect(credit?.textContent).toContain(
      'Photo: Person 1, CC BY 4.0, cropped',
    );
    expect(credit?.hasAttribute('aria-label')).toBe(false);
  });

  it('only follows the scrolling of its own page', async () => {
    const scroller = document.body.appendChild(document.createElement('div'));
    const form = document.body.appendChild(document.createElement('div'));
    await render({});
    scroller.append(page);
    const isSolid = () => page.querySelector('.bar.solid') !== null;
    const scroll = async (element: HTMLElement) => {
      element.scrollTop = 500;
      element.dispatchEvent(new Event('scroll'));
      await fixture.whenStable();
    };

    await scroll(form);
    expect(isSolid()).toBe(false);

    await scroll(scroller);
    expect(isSolid()).toBe(true);
    scroller.remove();
    form.remove();
  });

  it('moves the focus along to a section', async () => {
    await render({});
    document.body.append(page);
    const section = page.querySelector<HTMLElement>('#section-size')!;
    section.scrollIntoView = vi.fn();

    [...page.querySelectorAll<HTMLButtonElement>('.contents button')]
      .at(-1)!
      .click();

    expect(section.scrollIntoView).toHaveBeenCalled();
    expect(document.activeElement).toBe(section.querySelector('h2'));
    page.remove();
  });

  it('follows and unfollows the animal', async () => {
    const selections = TestBed.inject(SearchResultSelectionService);
    await render({});

    button('Follow').click();
    await fixture.whenStable();
    expect(selections.followed()).toEqual([animal]);

    button('Following').click();
    await fixture.whenStable();
    expect(selections.followed()).toEqual([]);
  });

  it('opens the map with only this animal', async () => {
    const navigate = vi
      .spyOn(TestBed.inject(Router), 'navigateByUrl')
      .mockResolvedValue(true);
    await render({});
    button('Scout for it here').click();

    expect(TestBed.inject(SearchResultSelectionService).only()).toEqual(animal);
    expect(navigate).toHaveBeenCalledWith('/map');
  });

  it('opens the form for a sighting', async () => {
    await render({});
    button('Log a sighting').click();
    expect(TestBed.inject(ModalService).isOpen('animal-log-sighting')).toBe(
      true,
    );
  });

  it('goes back to Explore when it was opened directly', async () => {
    const navigate = vi
      .spyOn(TestBed.inject(Router), 'navigateByUrl')
      .mockResolvedValue(true);
    await render({});
    button('Back').click();
    expect(navigate).toHaveBeenCalledWith('/discover');
  });

  it.each([
    [1, 'You logged it once.'],
    [2, 'You logged it twice.'],
    [3, 'You logged it 3 times.'],
  ])('counts %i own sightings', async (count, text) => {
    user.set({ user: { id: 'me' } });
    occurrences.set([
      ...Array.from({ length: count }, (_, index) => ({
        id: `owl-${index}`,
        species: { id: 492 },
        observed_at: `2026-11-0${index + 1}T08:00:00Z`,
      })),
      { id: 'fox', species: { id: 7 }, observed_at: '2026-11-09T08:00:00Z' },
    ] as unknown as Occurrence[]);
    await render({});

    const slip = page.querySelector('.slip')!;
    expect(slip.textContent?.replace(/\s+/g, ' ')).toContain(text);
    expect(slip.querySelector('a')?.getAttribute('href')).toBe(
      `/sightings/owl-${count - 1}`,
    );
  });

  it('does not mention sightings when signed out', async () => {
    occurrences.set([
      { id: 'owl', species: { id: 492 } },
    ] as unknown as Occurrence[]);
    await render({});
    expect(page.querySelector('.slip')).toBeNull();
  });
});
