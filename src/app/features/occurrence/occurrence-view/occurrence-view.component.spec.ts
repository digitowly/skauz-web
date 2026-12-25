import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { Location } from '@angular/common';
import { BehaviorSubject } from 'rxjs';
import { vi } from 'vitest';

import { OccurrenceViewComponent } from './occurrence-view.component';
import { UserOccurrenceService } from '../../../services/occurrence/user-occurrences/user-occurrence.service';
import { UserOccurrencesService } from '../../../services/occurrence/user-occurrences/user-occurrences.service';
import {
  Occurrence,
  SubmissionStatus,
} from '../../../services/occurrence/occurrence.model';
import { OccurrencePublicationService } from '../../../services/occurrence/occurrence-publication/occurrence-publication.service';
import { OccurrenceValidationService } from '../../../services/occurrence/occurrence-validation/occurrence-validation.service';
import { OccurrenceValidationResponse } from '../../../services/occurrence/occurrence-validation/occurrence-validation.model';
import { UserProfileService } from '../../../services/user/user-data/user-profile.service';
import { ModalService } from '../../../services/modal/modal.service';
import { EditOccurrenceModalComponent } from '../../modals/edit-occurrence-modal/edit-occurrence-modal.component';

describe('OccurrenceViewComponent', () => {
  let component: OccurrenceViewComponent;
  let fixture: ComponentFixture<OccurrenceViewComponent>;
  const routeParams = new BehaviorSubject({ id: 'test-id' });
  const occurrenceValue = signal<Occurrence | undefined>(undefined);
  const isLoading = signal(false);
  const occurrenceId = signal('');
  const reload = vi.fn();
  const reloadOccurrences = vi.fn();
  const occurrenceStatus = signal<
    'idle' | 'error' | 'loading' | 'reloading' | 'resolved' | 'local'
  >('resolved');
  const validationStatus = signal<
    'idle' | 'error' | 'loading' | 'reloading' | 'resolved' | 'local'
  >('idle');
  const validationValue = signal<OccurrenceValidationResponse | undefined>(
    undefined,
  );
  const clearValidationResult = vi.fn();
  const reloadProfile = vi.fn();
  const profile = signal<{ user: { id: string } } | null>(null);
  const validate = vi.fn();
  const publish = vi.fn();
  const unpublish = vi.fn();
  // Only a public sighting has the menu, which offers to make it private.
  const visibility = (): string =>
    fixture.nativeElement.querySelector('[data-test-id="occurrence-visibility"]')
      ?.textContent ?? 'Private';
  const statusBlock = (): string =>
    fixture.nativeElement.querySelector('[data-test-id="occurrence-status"]')
      .textContent;

  beforeEach(async () => {
    routeParams.next({ id: 'test-id' });
    occurrenceValue.set(undefined);
    isLoading.set(false);
    occurrenceId.set('');
    reload.mockReset();
    reloadOccurrences.mockReset();
    reloadProfile.mockReset();
    profile.set({ user: { id: 'scout-id' } });
    validate.mockReset();
    publish.mockReset();
    unpublish.mockReset();
    reload.mockImplementation(() => {
      occurrenceStatus.set('reloading');
      return true;
    });
    occurrenceStatus.set('resolved');
    validationStatus.set('idle');
    validationValue.set(undefined);
    clearValidationResult.mockReset();
    clearValidationResult.mockImplementation(
      (result: OccurrenceValidationResponse | undefined) => {
        validationValue.set(result);
        validationStatus.set('local');
      },
    );

    await TestBed.configureTestingModule({
      imports: [OccurrenceViewComponent],
      providers: [
        {
          provide: UserProfileService,
          useValue: {
            profileResource: {
              status: signal('resolved'),
              value: profile,
              reload: reloadProfile,
            },
          },
        },
        {
          provide: ActivatedRoute,
          useValue: { params: routeParams },
        },
        {
          provide: UserOccurrenceService,
          useValue: {
            id: occurrenceId,
            resource: {
              value: occurrenceValue,
              isLoading,
              status: occurrenceStatus,
              reload,
            },
          },
        },
        {
          provide: UserOccurrencesService,
          useValue: { resource: { reload: reloadOccurrences } },
        },
        {
          provide: OccurrencePublicationService,
          useValue: {
            isLoading: signal(false),
            publish,
            unpublish,
            canPublish: (value: Occurrence) =>
              !value.is_visible &&
              (value.status === SubmissionStatus.VERIFIED ||
                value.status.startsWith('geo_')),
            isPublishing: () => false,
            isUnpublishing: () => false,
            hasPublishError: () => false,
            hasUnpublishError: () => false,
          },
        },
        {
          provide: OccurrenceValidationService,
          useValue: {
            resource: {
              value: validationValue,
              status: validationStatus,
              isLoading: signal(false),
              set: clearValidationResult,
            },
            validate,
            isValidating: () => false,
            hasError: () => false,
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(OccurrenceViewComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('loads the occurrence from the route id', () => {
    expect(occurrenceId()).toBe('test-id');
  });

  it('refetches a previously viewed occurrence when its detail page is reopened', async () => {
    occurrenceValue.set(occurrence());
    fixture.detectChanges();
    expect(visibility()).toContain('Private');
    fixture.destroy();
    reload.mockClear();

    fixture = TestBed.createComponent(OccurrenceViewComponent);
    await fixture.whenStable();

    expect(reload).toHaveBeenCalledOnce();

    occurrenceValue.set({ ...occurrence(), is_visible: true });
    occurrenceStatus.set('resolved');
    await fixture.whenStable();

    expect(visibility()).toContain('Public');
    expect(reload).toHaveBeenCalledOnce();
  });

  it('renders the occurrence details', () => {
    occurrenceValue.set(
      occurrence({ quantity_estimate: 'pair', sex: 'female', behavior: 'Foraging' }),
    );
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;
    expect(text).toContain('Red fox');
    expect(text).toContain('Seen near the forest edge');
    expect(text).toContain('90%');
    expect(text).toContain('visual');
    expect(text).toContain('pair');
    expect(text).toContain('female');
    expect(text).toContain('Foraging');
    expect(text).toContain('52.52');
    expect(fixture.nativeElement.querySelector('occurrence-location-map')).toBeTruthy();
    expect(visibility()).toContain('Private');
    expect(statusBlock()).toContain('Verified · private');
  });

  it('heads the page with the sighting and the time it was seen', () => {
    occurrenceValue.set(occurrence());
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('h1')).toHaveLength(1);
    const header = fixture.nativeElement.querySelector('.occurrence-summary');
    expect(header.querySelector('.eyebrow').textContent).toContain(
      'Your sighting',
    );
    expect(header.querySelector('h1').textContent).toContain('Red fox');
    expect(header.querySelector('time').getAttribute('datetime')).toBe(
      occurrence().observed_at,
    );
  });

  it('offers to make a sighting public on the page once verified, and private from the menu', () => {
    const more = (): HTMLButtonElement | null =>
      fixture.nativeElement.querySelector('[data-test-id="occurrence-more"]');
    const publish = (): HTMLButtonElement | null =>
      fixture.nativeElement.querySelector('.detail-actions [data-test-id="occurrence-publish"]');

    occurrenceValue.set(occurrence({ status: SubmissionStatus.IN_REVIEW }));
    fixture.detectChanges();
    expect(more()).toBeNull();
    expect(publish()).toBeNull();

    occurrenceValue.set(occurrence({ status: SubmissionStatus.VERIFIED }));
    fixture.detectChanges();
    expect(more()).toBeNull();
    expect(publish()?.textContent?.trim()).toBe('Make public');

    occurrenceValue.set(occurrence({ status: SubmissionStatus.VERIFIED, is_visible: true }));
    fixture.detectChanges();
    expect(publish()).toBeNull();
    expect(more()?.getAttribute('popovertarget')).toBe('sharing-menu');
    const items = Array.from<HTMLButtonElement>(
      fixture.nativeElement.querySelectorAll('#sharing-menu[popover] [role="menuitem"]'),
    ).map((item) => item.textContent?.trim());
    expect(items).toEqual(['Make private']);
  });

  it('goes back where the reader came from, or to the list when opened directly', () => {
    occurrenceValue.set(occurrence());
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    const location = TestBed.inject(Location);
    const back = vi.spyOn(location, 'back').mockImplementation(() => undefined);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const button = (): HTMLButtonElement =>
      fixture.nativeElement.querySelector('[data-test-id="occurrence-back"]');

    // This test's router has not navigated yet, as when the page is opened directly.
    button().click();
    expect(navigate).toHaveBeenCalledWith(['/sightings']);
    expect(back).not.toHaveBeenCalled();

    Object.defineProperty(router, 'lastSuccessfulNavigation', {
      value: () => ({ previousNavigation: {} }),
    });
    button().click();
    expect(back).toHaveBeenCalledOnce();
  });

  it('names the species verification resolved under the sighting', () => {
    occurrenceValue.set(occurrence());
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.scientific-name')).toBeNull();

    occurrenceValue.set(occurrence({ scientific_name: 'Vulpes vulpes' }));
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector('.occurrence-summary .scientific-name').textContent,
    ).toContain('Vulpes vulpes');
  });

  it('shows the title in the bar once it scrolls above the page', () => {
    let report: IntersectionObserverCallback = () => undefined;
    const observe = vi.fn();
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: IntersectionObserverCallback) {
          report = callback;
        }
        observe = observe;
        disconnect = vi.fn();
      },
    );
    occurrenceValue.set(occurrence());
    fixture.detectChanges();
    const barTitle = () =>
      fixture.nativeElement.querySelector('[data-test-id="occurrence-bar-title"]');
    const scroll = (isIntersecting: boolean, top: number) => {
      report(
        [{ isIntersecting, boundingClientRect: { top } } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      );
      fixture.detectChanges();
    };

    expect(observe).toHaveBeenCalledWith(fixture.nativeElement.querySelector('h1'));
    expect(barTitle().classList).not.toContain('is-shown');
    expect(fixture.nativeElement.querySelector('[data-test-id="occurrence-header-image"]')).not.toBeNull();

    scroll(false, -40);
    expect(barTitle().classList).toContain('is-shown');
    expect(barTitle().getAttribute('aria-hidden')).toBe('false');

    scroll(false, 900);
    expect(barTitle().classList).not.toContain('is-shown');

    scroll(true, 120);
    expect(barTitle().classList).not.toContain('is-shown');
    vi.unstubAllGlobals();
  });

  it.each([
    [SubmissionStatus.DRAFT, false, 'Not checked yet', false, 'occurrence-verify'],
    [SubmissionStatus.IN_REVIEW, false, 'Checking · 0 of 4', true, null],
    [SubmissionStatus.NAME_VERIFIED, false, 'Checking · 1 of 4', true, null],
    [SubmissionStatus.REJECTED, false, 'Needs a fix', true, 'occurrence-fix'],
    [SubmissionStatus.GEO_COUNTRY_VERIFIED, false, 'Verified · private', true, 'occurrence-publish'],
    [SubmissionStatus.VERIFIED, false, 'Verified · private', false, 'occurrence-publish'],
    [SubmissionStatus.VERIFIED, true, 'Verified · public', false, 'occurrence-unpublish'],
    [SubmissionStatus.UNKNOWN, false, 'Status unavailable', false, null],
  ] as const)(
    'shows one status and action for %s (public: %s)',
    (status, is_visible, title, showsChecks, action) => {
      occurrenceValue.set(occurrence({ status, is_visible }));
      fixture.detectChanges();

      expect(statusBlock()).toContain(title);
      expect(!!fixture.nativeElement.querySelector('[role="progressbar"]')).toBe(showsChecks);
      for (const id of [
        'occurrence-verify',
        'occurrence-fix',
        'occurrence-publish',
        'occurrence-unpublish',
      ]) {
        expect(!!fixture.nativeElement.querySelector(`[data-test-id="${id}"]`)).toBe(id === action);
      }
    },
  );

  it('marks the failed check of a rejected sighting', () => {
    occurrenceValue.set(occurrence({ status: SubmissionStatus.REJECTED }));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.validation-step--failed')).toBeTruthy();
  });

  it('starts the check of a draft', () => {
    occurrenceValue.set(occurrence({ status: SubmissionStatus.DRAFT }));
    fixture.detectChanges();

    fixture.nativeElement.querySelector('[data-test-id="occurrence-verify"]').click();
    expect(validate).not.toHaveBeenCalled();
    expect(TestBed.inject(ModalService).isOpen('verify-occurrence')).toBe(true);

    (component as unknown as { verify(): void }).verify();

    expect(TestBed.inject(ModalService).isOpen('verify-occurrence')).toBe(false);
    expect(validate).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'test-id' }),
    );
  });

  it('asks before making a sighting public', async () => {
    occurrenceValue.set(occurrence());
    fixture.detectChanges();
    const modals = TestBed.inject(ModalService);

    fixture.nativeElement.querySelector('[data-test-id="occurrence-publish"]').click();
    expect(modals.isOpen('publish-occurrence')).toBe(true);

    publish.mockResolvedValue(true);
    await (component as unknown as { publish(): Promise<void> }).publish();

    expect(publish).toHaveBeenCalled();
    expect(modals.isOpen('publish-occurrence')).toBe(false);
    expect(reload).toHaveBeenCalled();
    expect(reloadOccurrences).toHaveBeenCalled();
  });

  it('keeps the dialog open when publishing fails', async () => {
    occurrenceValue.set(occurrence());
    fixture.detectChanges();
    const modals = TestBed.inject(ModalService);
    fixture.nativeElement.querySelector('[data-test-id="occurrence-publish"]').click();

    publish.mockResolvedValue(false);
    await (component as unknown as { publish(): Promise<void> }).publish();

    expect(modals.isOpen('publish-occurrence')).toBe(true);
    expect(reloadOccurrences).not.toHaveBeenCalled();
  });

  it('asks before making a public sighting private', async () => {
    occurrenceValue.set(
      occurrence({ status: SubmissionStatus.VERIFIED, is_visible: true }),
    );
    fixture.detectChanges();
    unpublish.mockResolvedValue(true);
    const modals = TestBed.inject(ModalService);

    fixture.nativeElement.querySelector('[data-test-id="occurrence-unpublish"]').click();
    expect(unpublish).not.toHaveBeenCalled();
    expect(modals.isOpen('unpublish-occurrence')).toBe(true);

    await (component as unknown as { unpublish(): Promise<void> }).unpublish();

    expect(unpublish).toHaveBeenCalled();
    expect(modals.isOpen('unpublish-occurrence')).toBe(false);
    expect(reloadOccurrences).toHaveBeenCalled();
  });

  it('keeps supporting fields visible in a labelled section', () => {
    occurrenceValue.set(occurrence());
    fixture.detectChanges();

    const details = fixture.nativeElement.querySelector('.facts');
    expect(details.textContent).toContain('Observer confidence');
    expect(details.textContent).toContain('90%');
    expect(fixture.nativeElement.textContent).toContain('Observation details');
    expect(fixture.nativeElement.querySelector('details, summary')).toBeNull();
  });

  it('updates the observation when navigating to another route id', async () => {
    occurrenceValue.set(occurrence());
    await fixture.whenStable();

    routeParams.next({ id: 'next-id' });
    occurrenceValue.set({
      ...occurrence(),
      id: 'next-id',
      submitted_name: 'Badger',
    });
    await fixture.whenStable();

    expect(occurrenceId()).toBe('next-id');
    expect(fixture.nativeElement.querySelector('h1').textContent).toContain(
      'Badger',
    );
    expect(fixture.nativeElement.querySelector('.facts').textContent).toContain('90%');
  });

  it.each(['', '   '])('omits empty observation notes (%j)', (description) => {
    occurrenceValue.set({ ...occurrence(), description });
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('.occurrence-description'),
    ).toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain(
      'No description provided',
    );
  });

  it('preserves paragraphs in the note', () => {
    const description = 'Near the forest edge.\n\nCrossed the path.';
    occurrenceValue.set({ ...occurrence(), description });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.occurrence-description').textContent).toBe(description);
  });

  it('uses readable fallbacks for missing metadata and formats detection values', () => {
    occurrenceValue.set({
      ...occurrence(),
      kingdom: '',
      evidence_type: ' ',
      detection_method: 'human_observation',
    });
    fixture.detectChanges();

    const details = fixture.nativeElement.querySelector('.facts');
    expect(details.textContent.match(/Not provided/g)).toHaveLength(1);
    expect(details.textContent).toContain('human observation');
    expect(details.textContent).not.toContain('Evidence');
  });

  it('keeps the current observation and controls visible during a refresh', async () => {
    occurrenceValue.set(occurrence());
    await fixture.whenStable();
    isLoading.set(true);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('h1').textContent).toContain(
      'Red fox',
    );
    expect(visibility()).toContain('Private');
    expect(fixture.nativeElement.querySelector('.loading-orbit')).toBeNull();
  });

  it('shows a loading state while the occurrence is loading', () => {
    isLoading.set(true);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('[role="status"]').textContent,
    ).toContain('Loading occurrence');
  });

  it('shows an empty state when the occurrence is unavailable', () => {
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Occurrence not found');
  });

  it('opens the edit modal from the header', () => {
    occurrenceValue.set(occurrence());
    fixture.detectChanges();
    const modals = TestBed.inject(ModalService);

    fixture.nativeElement
      .querySelector('[data-test-id="occurrence-edit"]')
      .click();

    expect(modals.isOpen('edit-occurrence')).toBe(true);
  });

  it('only shows a public sighting to people who did not log it', () => {
    for (const reader of [{ user: { id: 'someone-else' } }, null]) {
      profile.set(reader);
      occurrenceValue.set(
        occurrence({ status: SubmissionStatus.VERIFIED, is_visible: true }),
      );
      fixture.detectChanges();

      const page: HTMLElement = fixture.nativeElement;
      expect(page.querySelector('h1')?.textContent).toContain('Red fox');
      expect(page.querySelector('.eyebrow')?.textContent).toBe('Sighting');
      expect(page.querySelector('[data-test-id="occurrence-edit"]')).toBeNull();
      expect(page.querySelector('[data-test-id="occurrence-more"]')).toBeNull();
      expect(
        fixture.debugElement.query(By.directive(EditOccurrenceModalComponent)),
      ).toBeNull();
    }
  });

  it('offers to fix a rejected sighting', () => {
    occurrenceValue.set(occurrence({ status: SubmissionStatus.REJECTED }));
    fixture.detectChanges();

    fixture.nativeElement
      .querySelector('[data-test-id="occurrence-fix"]')
      .click();

    expect(TestBed.inject(ModalService).isOpen('edit-occurrence')).toBe(true);
  });

  it('reloads the sighting and list after an edit', () => {
    occurrenceValue.set(occurrence());
    fixture.detectChanges();
    reload.mockClear();

    fixture.debugElement
      .query(By.directive(EditOccurrenceModalComponent))
      .componentInstance.saved.emit(occurrence());

    expect(reload).toHaveBeenCalled();
    expect(reloadOccurrences).toHaveBeenCalled();
  });

  it('returns to the sightings list after a delete', () => {
    occurrenceValue.set(occurrence());
    fixture.detectChanges();
    const navigate = vi
      .spyOn(TestBed.inject(Router), 'navigate')
      .mockResolvedValue(true);

    fixture.debugElement
      .query(By.directive(EditOccurrenceModalComponent))
      .componentInstance.deleted.emit();

    expect(navigate).toHaveBeenCalledWith(['/sightings']);
    expect(reloadOccurrences).toHaveBeenCalled();
    expect(reloadProfile).toHaveBeenCalled();
  });

  it('reloads and clears the result after validation completes', () => {
    occurrenceValue.set({
      ...occurrence(),
      status: SubmissionStatus.DRAFT,
    });
    validationValue.set(validationResponse());
    validationStatus.set('resolved');
    TestBed.tick();
    fixture.detectChanges();

    expect(reload).toHaveBeenCalledOnce();
    expect(statusBlock()).toContain('Verified · private');

    occurrenceStatus.set('resolved');
    TestBed.tick();

    expect(clearValidationResult).toHaveBeenCalledWith(undefined);
  });
});

function occurrence(overrides: Partial<Occurrence> = {}): Occurrence {
  return {
    id: 'test-id',
    author: { id: 'scout-id', nickname: 'Scout', image: '', role: 'user' },
    submitted_name: 'Red fox',
    description: 'Seen near the forest edge',
    confidence: 0.9,
    observed_at: '2026-08-19T08:00:00Z',
    status: SubmissionStatus.GEO_COUNTRY_VERIFIED,
    is_visible: false,
    kingdom: 'Animalia',
    detection_method: 'visual',
    evidence_type: 'photo',
    coordinates: { latitude: 52.52, longitude: 13.405 },
    ...overrides,
  };
}

function validationResponse(): OccurrenceValidationResponse {
  return {
    id: 'test-id',
    status: SubmissionStatus.GEO_REGION_VERIFIED,
    validation: {
      has_specific_name: true,
      has_valid_continent: true,
      has_valid_country: true,
      has_valid_region: true,
      has_valid_locality: null,
    },
  };
}
