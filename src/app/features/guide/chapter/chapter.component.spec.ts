import { provideZonelessChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FieldGuideService } from '../../../services/field-guide/field-guide.service';
import { SearchResultSelectionService } from '../../search/services/search-result-selection/search-result-selection.service';
import { ChapterComponent } from './chapter.component';

describe('ChapterComponent', () => {
  const groups = [
    { id: 'song', taxon_group: 'birds', species_count: 370 },
    { id: 'hoofed', taxon_group: 'mammals', species_count: 25 },
    { id: 'bats', taxon_group: 'mammals', species_count: 51 },
  ];
  const deer = {
    id: 7,
    name: 'Roe deer',
    binomial_name: 'Capreolus capreolus',
    taxonKey: '5220126',
    thumbnail: '',
    group: 'hoofed',
  };
  let fixture: ComponentFixture<ChapterComponent>;
  let list: any;

  async function render(group: string, followed: unknown[] = []) {
    list = {
      animals: signal<unknown[]>([]),
      isComplete: signal(false),
      hasFailed: signal(false),
      loadMore: vi.fn(async () => {}),
    };
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        {
          provide: FieldGuideService,
          useValue: {
            groups: signal(groups),
            chapter: () => list,
            chapterNumber: (id: string) =>
              groups.findIndex((other) => other.id === id) + 1 || null,
          },
        },
        {
          provide: SearchResultSelectionService,
          useValue: { followed: signal(followed) },
        },
      ],
    });
    fixture = TestBed.createComponent(ChapterComponent);
    fixture.componentRef.setInput('group', group);
    await fixture.whenStable();
  }

  const find = (selector: string): HTMLElement | null =>
    fixture.nativeElement.querySelector(selector);

  beforeEach(() => TestBed.resetTestingModule());

  it('leads back to its half of the contents', async () => {
    await render('hoofed');
    expect(find('.way')?.textContent).toContain('Chapter 2');
    expect(find('.way a')?.getAttribute('href')).toBe(
      '/discover/guide?kind=mammals',
    );
    expect(find('.count')?.textContent).toContain('25 species in Europe');
  });

  it('shows the animals as plates and marks the followed ones', async () => {
    await render('hoofed', [deer]);
    expect(list.loadMore).toHaveBeenCalled();
    list.animals.set([deer, { ...deer, id: 8, taxonKey: '1' }]);
    await fixture.whenStable();

    const plates = fixture.nativeElement.querySelectorAll('.plates li');
    expect(plates[0].textContent).toContain('Pl. 1');
    expect(plates[0].textContent).toContain('Following');
    expect(plates[1].textContent).toContain('Pl. 2');
    expect(plates[1].textContent).not.toContain('Following');
    expect(plates[0].querySelector('a').getAttribute('href')).toBe(
      '/discover/animal/capreolus-capreolus',
    );
  });

  it('turns to the chapters around it once all animals are there', async () => {
    await render('hoofed');
    expect(find('.turn')).toBeNull();
    list.isComplete.set(true);
    await fixture.whenStable();

    const ways = [...fixture.nativeElement.querySelectorAll('.turn a')].map(
      (way: HTMLElement) => way.getAttribute('href'),
    );
    expect(ways).toEqual(['/discover/guide/song', '/discover/guide/bats']);
  });

  it('loads more when its end comes close', async () => {
    let reach = (_: { isIntersecting: boolean }[]) => {};
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: typeof reach) {
          reach = callback;
        }
        observe() {}
        disconnect() {}
      },
    );
    await render('hoofed');
    list.loadMore.mockClear();

    reach([{ isIntersecting: false }]);
    expect(list.loadMore).not.toHaveBeenCalled();
    reach([{ isIntersecting: true }]);
    expect(list.loadMore).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });

  it('can try again after a failure', async () => {
    await render('hoofed');
    list.hasFailed.set(true);
    await fixture.whenStable();
    list.loadMore.mockClear();
    find('[role="alert"] button')?.click();
    expect(list.loadMore).toHaveBeenCalledTimes(1);
  });

  it('says when there is no such chapter', async () => {
    await render('dragons');
    expect(fixture.nativeElement.textContent).toContain('no such chapter');
    expect(list.loadMore).not.toHaveBeenCalled();
  });
});
