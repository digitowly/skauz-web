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
  const profileStatus = signal('resolved');
  const profile = signal<{ user: { id: string } } | null>(null);
  const validate = vi.fn();
  const publish = vi.fn();
  const unpublish = vi.fn();
  const text = (id: string): string =>
    fixture.nativeElement.querySelector(`[data-test-id="${id}"]`)
      ?.textContent ?? '';
  const visibility = (): string => text('occurrence-visibility');
  const tags = (): string => text('occurrence-tags');

  beforeEach(async () => {
    routeParams.next({ id: 'test-id' });
    occurrenceValue.set(undefined);
    isLoading.set(false);
    occurrenceId.set('');
    reload.mockReset();
    reloadOccurrences.mockReset();
    reloadProfile.mockReset();
    profile.set({ user: { id: 'scout-id' } });
    profileStatus.set('resolved');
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
              status: profileStatus,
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

  it('shows the sighting as a record', () => {
    occurrenceValue.set(
      occurrence({
        quantity_estimate: 'pair',
        sex: 'female',
        behavior: 'Foraging',
        time_start: '07:30:00',
        time_end: '07:50:00',
      }),
    );
    fixture.detectChanges();

    const page: HTMLElement = fixture.nativeElement;
    expect(page.querySelectorAll('h1')).toHaveLength(1);
    expect(page.querySelector('h1')?.textContent).toContain('Red fox');
    expect(page.querySelector('time')?.getAttribute('datetime')).toBe(
      occurrence().observed_at,
    );
    expect(page.querySelector('time')?.textContent?.replace(/\s+/g, ' ')).toBe(
      'Aug 19, 2026, 7:30 – 7:50 AM',
    );
    expect(page.querySelector('.occurrence-description')?.textContent).toBe(
      'Seen near the forest edge',
    );
    expect(
      Array.from(page.querySelectorAll('.facts dd')).map((fact) =>
        fact.textContent?.trim(),
      ),
    ).toEqual(['Saw it', 'A pair', 'Female', 'Unknown', 'Foraging', 'Certain']);
    expect(page.querySelector('.coordinates')?.textContent?.trim()).toBe(
      '52.5200° N, 13.4050° E',
    );
    expect(page.querySelector('occurrence-location-map')).toBeTruthy();
    expect(tags()).toContain('Yours');
    expect(tags()).toContain('Verified');
    expect(visibility()).toBe('Private until you share it');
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

  it('leads to the animal once Skauz knows it', () => {
    const navigate = vi
      .spyOn(TestBed.inject(Router), 'navigateByUrl')
      .mockResolvedValue(true);
    occurrenceValue.set(occurrence({ scientific_name: 'Vulpes vulpes' }));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.book-strip')).toBeNull();

    occurrenceValue.set(
      occurrence({
        scientific_name: 'Vulpes vulpes',
        species: { id: 1, thumbnail: null },
      }),
    );
    fixture.detectChanges();
    const strip = fixture.nativeElement.querySelector('.book-strip');
    expect(strip.textContent).toContain('Vulpes vulpes');

    strip.click();
    expect(navigate).toHaveBeenCalledWith('/discover/animal/vulpes-vulpes');
  });

  it.each([
    [
      SubmissionStatus.DRAFT,
      false,
      'Not checked',
      'Not checked yet',
      false,
      ['occurrence-edit', 'occurrence-verify'],
    ],
    [
      SubmissionStatus.IN_REVIEW,
      false,
      'Checking',
      'checking the name and the place',
      true,
      ['occurrence-edit', 'occurrence-publish'],
    ],
    [
      SubmissionStatus.NAME_VERIFIED,
      false,
      'Place not checked',
      "couldn't check the place",
      true,
      ['occurrence-edit', 'occurrence-verify'],
    ],
    [
      SubmissionStatus.REJECTED,
      false,
      'Needs a fix',
      'keep the sighting as it is',
      false,
      ['occurrence-fix'],
    ],
    [
      SubmissionStatus.GEO_COUNTRY_VERIFIED,
      false,
      'Verified',
      'as far as Skauz knows it',
      true,
      ['occurrence-edit', 'occurrence-publish'],
    ],
    [
      SubmissionStatus.VERIFIED,
      false,
      'Verified',
      'counts for science',
      true,
      ['occurrence-edit', 'occurrence-publish'],
    ],
    [
      SubmissionStatus.VERIFIED,
      true,
      'Public',
      'counts for science',
      true,
      ['occurrence-edit', 'occurrence-unpublish'],
    ],
    [
      SubmissionStatus.UNKNOWN,
      false,
      'Unavailable',
      'available right now',
      false,
      ['occurrence-edit'],
    ],
  ])(
    'explains %s (public: %s) and offers what fits',
    (status, is_visible, tag, explained, showsChecks, actions) => {
      occurrenceValue.set(occurrence({ status, is_visible }));
      fixture.detectChanges();

      expect(tags()).toContain(tag);
      expect(text('occurrence-checks')).toContain(explained);
      expect(
        !!fixture.nativeElement.querySelector('[role="progressbar"]'),
      ).toBe(showsChecks);
      const offered = [
        'occurrence-edit',
        'occurrence-fix',
        'occurrence-verify',
        'occurrence-publish',
        'occurrence-unpublish',
      ].filter((id) =>
        fixture.nativeElement.querySelector(`[data-test-id="${id}"]`),
      );
      expect(offered).toEqual(actions);
    },
  );

  it('says why a sighting cannot be shared before it is checked', () => {
    occurrenceValue.set(occurrence({ status: SubmissionStatus.IN_REVIEW }));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).not.toContain(
      "You can share it once it's checked",
    );

    fixture.nativeElement
      .querySelector('[data-test-id="occurrence-publish"]')
      .click();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(
      "You can share it once it's checked",
    );
    expect(TestBed.inject(ModalService).isOpen('publish-occurrence')).toBe(
      false,
    );
  });

  it('starts the check of a draft', () => {
    occurrenceValue.set(occurrence({ status: SubmissionStatus.DRAFT }));
    fixture.detectChanges();

    fixture.nativeElement
      .querySelector('[data-test-id="occurrence-verify"]')
      .click();
    expect(validate).not.toHaveBeenCalled();
    expect(TestBed.inject(ModalService).isOpen('verify-occurrence')).toBe(true);

    (component as unknown as { verify(): void }).verify();

    expect(TestBed.inject(ModalService).isOpen('verify-occurrence')).toBe(
      false,
    );
    expect(validate).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'test-id' }),
    );
  });

  it('asks before making a sighting public', async () => {
    occurrenceValue.set(occurrence());
    fixture.detectChanges();
    const modals = TestBed.inject(ModalService);

    fixture.nativeElement
      .querySelector('[data-test-id="occurrence-publish"]')
      .click();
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
    fixture.nativeElement
      .querySelector('[data-test-id="occurrence-publish"]')
      .click();

    publish.mockResolvedValue(false);
    await (component as unknown as { publish(): Promise<void> }).publish();

    expect(modals.isOpen('publish-occurrence')).toBe(true);
    expect(reloadOccurrences).not.toHaveBeenCalled();
  });

  it('makes a public sighting private at once', async () => {
    occurrenceValue.set(
      occurrence({ status: SubmissionStatus.VERIFIED, is_visible: true }),
    );
    fixture.detectChanges();
    unpublish.mockResolvedValue(true);
    expect(visibility()).toBe('Public. Anyone can see it');

    fixture.nativeElement
      .querySelector('[data-test-id="occurrence-unpublish"]')
      .click();
    await fixture.whenStable();

    expect(unpublish).toHaveBeenCalled();
    expect(reloadOccurrences).toHaveBeenCalled();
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
    expect(fixture.nativeElement.querySelector('.facts').textContent).toContain(
      'Certain',
    );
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

    expect(
      fixture.nativeElement.querySelector('.occurrence-description')
        .textContent,
    ).toBe(description);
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

  it('waits for the profile before it says whose sighting it is', () => {
    profileStatus.set('loading');
    occurrenceValue.set(occurrence());
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Loading occurrence');
    expect(fixture.nativeElement.textContent).not.toContain('Skauz scout');

    profileStatus.set('resolved');
    fixture.detectChanges();
    expect(tags()).toContain('Yours');
  });

  it('asks for a name before anything else', () => {
    occurrenceValue.set(occurrence({ submitted_name: '' }));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.fix').textContent).toContain(
      'This sighting needs a name',
    );
    expect(text('occurrence-fix')).toContain('Name it');
    expect(text('occurrence-checks')).toContain('once it has a name');
  });

  it('can check a place again', () => {
    occurrenceValue.set(occurrence({ status: SubmissionStatus.NAME_VERIFIED }));
    fixture.detectChanges();
    expect(text('occurrence-verify')).toContain('Check again');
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
      expect(tags()).not.toContain('Yours');
      expect(visibility()).toBe('Skauz scout');
      expect(page.querySelector('[data-test-id="occurrence-edit"]')).toBeNull();
      expect(
        page.querySelector('[data-test-id="occurrence-unpublish"]'),
      ).toBeNull();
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
    expect(tags()).toContain('Verified');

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
