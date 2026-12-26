import {
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  LOCALE_ID,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { Location } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { IconComponent } from '../../../components/icon/icon.component';
import {
  IllustrationComponent,
  illustrationColour,
} from '../../../components/illustration/illustration.component';
import { FieldGuideService } from '../../../services/field-guide/field-guide.service';
import { ModalService } from '../../../services/modal/modal.service';
import { SpeciesContentService } from '../../../services/species-content/species-content.service';
import { UserOccurrencesService } from '../../../services/occurrence/user-occurrences/user-occurrences.service';
import { UserProfileService } from '../../../services/user/user-data/user-profile.service';
import { LogOccurrenceModalComponent } from '../../modals/log-occurrence-modal/log-occurrence-modal.component';
import { newestFirst } from '../../occurrence/sighting';
import { SearchResultSelectionService } from '../../search/services/search-result-selection/search-result-selection.service';
import {
  animalSections,
  classification,
  factSource,
  photoCredit,
} from '../animal-facts';
import { groupEmblem, groupName } from '../animal-groups';
import { scientificNameFrom } from '../animal-link';
import { PhotoViewerComponent } from '../photo-viewer/photo-viewer.component';
import { PrintDotsComponent } from '../print-dots/print-dots.component';

const LONG_WORD = 11;
const MOUNTED_PHOTOS = 3;
const BAR_HEIGHT = 120;

/** An entry of the field guide. Nothing on it is fixed: what isn't known isn't mentioned. */
@Component({
  selector: 'animal-page',
  imports: [
    IconComponent,
    IllustrationComponent,
    LogOccurrenceModalComponent,
    PhotoViewerComponent,
    PrintDotsComponent,
    RouterLink,
  ],
  templateUrl: './animal-page.component.html',
  styleUrl: './animal-page.component.scss',
})
export class AnimalPageComponent {
  /** The scientific name as it stands in the address. */
  readonly animal = input.required<string>();

  private readonly content = inject(SpeciesContentService);
  private readonly guide = inject(FieldGuideService);
  private readonly selections = inject(SearchResultSelectionService);
  private readonly sightings = inject(UserOccurrencesService);
  private readonly profile = inject(UserProfileService).profileResource;
  private readonly modals = inject(ModalService);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly locale = inject(LOCALE_ID);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);

  private readonly picture = viewChild<ElementRef<HTMLElement>>('picture');
  private readonly hasPreviousRoute =
    (this.router.currentNavigation() ?? this.router.lastSuccessfulNavigation())
      ?.previousNavigation != null;

  protected readonly status = this.content.entryResource.status;
  protected readonly entry = computed(() =>
    this.content.entryResource.hasValue()
      ? this.content.entryResource.value()
      : null,
  );
  protected readonly name = computed(() => {
    const entry = this.entry();
    return entry?.profile.name || entry?.animal.name || '';
  });
  protected readonly hasLongWord = computed(() =>
    this.name()
      .split(/[\s-]/)
      .some((word) => word.length > LONG_WORD),
  );
  protected readonly classification = computed(() => {
    const entry = this.entry();
    return entry ? classification(entry.profile) : '';
  });
  protected readonly paragraphs = computed(
    () => this.entry()?.profile.description?.paragraphs ?? [],
  );
  private readonly brokenHero = signal<string | null>(null);
  protected readonly hero = computed(() => {
    const image = this.entry()?.profile.header_image;
    return image && image.url !== this.brokenHero() ? image : null;
  });
  protected readonly emblem = computed(() => {
    const profile = this.entry()?.profile;
    return groupEmblem(
      profile?.group,
      profile?.taxonomy.class === 'Mammalia' ? 'mammals' : 'birds',
    );
  });
  protected readonly emblemColour = computed(() =>
    illustrationColour(this.emblem()),
  );
  protected readonly chapter = computed(() => {
    const group = this.entry()?.profile.group;
    const name = groupName(group);
    return group && name
      ? { id: group, name, number: this.guide.chapterNumber(group) }
      : null;
  });
  protected readonly photos = computed(() => {
    const hero = this.hero();
    const gallery = this.entry()?.profile.gallery ?? [];
    return hero
      ? [hero, ...gallery.filter(({ url }) => url !== hero.url)]
      : gallery;
  });
  protected readonly morePhotos = computed(() =>
    this.photos().slice(this.hero() ? 1 : 0),
  );
  protected readonly mounted = computed(() =>
    this.morePhotos().slice(0, MOUNTED_PHOTOS),
  );
  protected readonly sections = computed(() => {
    const entry = this.entry();
    return entry ? animalSections(entry.profile, this.locale) : [];
  });
  protected readonly isNumbered = computed(() => this.sections().length > 3);
  protected readonly factSources = computed(() =>
    this.sections().length
      ? (this.entry()?.profile.credits ?? []).map(factSource)
      : [],
  );
  protected readonly isFollowed = computed(() => {
    const entry = this.entry();
    return !!entry && this.selections.isFollowed(entry.animal);
  });
  protected readonly ownSightings = computed(() => {
    const entry = this.entry();
    if (
      !entry ||
      !this.profile.hasValue() ||
      !this.sightings.resource.hasValue()
    )
      return [];
    return newestFirst(this.sightings.resource.value() ?? []).filter(
      ({ species, scientific_name }) =>
        species?.id === entry.profile.species_id ||
        scientific_name === entry.profile.binomial_name,
    );
  });

  protected readonly showsCredit = signal(false);
  protected readonly isPastPicture = signal(false);
  protected readonly highlighted = signal('');
  protected readonly photoCredit = photoCredit;
  protected readonly whoTookIt = $localize`:@@photoWho:Who took this photo?`;
  protected readonly logModalId = 'animal-log-sighting';

  constructor() {
    effect(() => {
      const name = scientificNameFrom(this.animal());
      untracked(() => this.content.open(name));
    });
    this.followScrolling();
  }

  protected goBack() {
    if (this.hasPreviousRoute) {
      this.location.back();
    } else {
      void this.router.navigateByUrl('/discover');
    }
  }

  protected retry() {
    this.content.entryResource.reload();
  }

  protected toggleFollow() {
    const animal = this.entry()?.animal;
    if (!animal) return;
    if (this.isFollowed()) {
      this.selections.unfollow(animal);
    } else {
      this.selections.addSelection(animal);
    }
  }

  protected scoutForIt() {
    const animal = this.entry()?.animal;
    if (!animal) return;
    this.selections.showOnly(animal);
    void this.router.navigateByUrl('/map');
  }

  protected log() {
    this.modals.open(this.logModalId);
  }

  protected goTo(section: string) {
    this.highlighted.set('');
    const target = this.element.nativeElement.querySelector(
      `#section-${section}`,
    );
    target?.scrollIntoView({
      behavior: this.prefersStillness() ? 'instant' : 'smooth',
    });
    target?.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
    requestAnimationFrame(() => this.highlighted.set(section));
  }

  protected openPhotoLabel(index: number) {
    return $localize`:@@photoOpen:Open photo ${index + 1}:number: of ${this.photos().length}:count:`;
  }

  protected heroFailed(url: string) {
    this.brokenHero.set(url);
  }

  /** The photo moves a little slower than the page, and the bar turns into a normal one behind it. */
  private followScrolling() {
    const follow = (event: Event) => {
      const picture = this.picture()?.nativeElement;
      const scroller = event.target;
      // Photos and forms on top of the page scroll too.
      if (
        !picture ||
        !(scroller instanceof Element) ||
        !scroller.contains(this.element.nativeElement)
      )
        return;
      const scrolled = scroller.scrollTop;
      this.isPastPicture.set(scrolled > picture.offsetHeight - BAR_HEIGHT);
      if (!this.prefersStillness()) {
        const shift = Math.min(scrolled, picture.offsetHeight) * 0.3;
        picture.style.setProperty('--shift', `${shift}px`);
      }
    };
    document.addEventListener('scroll', follow, {
      capture: true,
      passive: true,
    });
    inject(DestroyRef).onDestroy(() =>
      document.removeEventListener('scroll', follow, { capture: true }),
    );
  }

  private prefersStillness() {
    return (
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    );
  }
}
