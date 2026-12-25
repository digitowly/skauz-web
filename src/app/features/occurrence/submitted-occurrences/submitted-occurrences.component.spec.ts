import { signal } from '@angular/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { SubmittedOccurrencesComponent } from './submitted-occurrences.component';
import { UserOccurrencesService } from '../../../services/occurrence/user-occurrences/user-occurrences.service';
import {
  Occurrence,
  SubmissionStatus,
} from '../../../services/occurrence/occurrence.model';
import { OccurrenceValidationService } from '../../../services/occurrence/occurrence-validation/occurrence-validation.service';
import { OccurrencePublicationService } from '../../../services/occurrence/occurrence-publication/occurrence-publication.service';
import { OccurrenceValidationResponse } from '../../../services/occurrence/occurrence-validation/occurrence-validation.model';
import { SpeciesLookupService } from '../../../services/species-lookup/species-lookup.service';
import { UserProfileService } from '../../../services/user/user-data/user-profile.service';

describe('SubmittedOccurrencesComponent', () => {
  let component: SubmittedOccurrencesComponent;
  let fixture: ComponentFixture<SubmittedOccurrencesComponent>;
  const validate = vi.fn();
  const publish = vi.fn();
  const unpublish = vi.fn();
  const reload = vi.fn();
  const clearValidationResult = vi.fn();
  const validationStatus = signal<
    'idle' | 'error' | 'loading' | 'reloading' | 'resolved' | 'local'
  >('idle');
  const occurrencesStatus = signal<
    'idle' | 'error' | 'loading' | 'reloading' | 'resolved' | 'local'
  >('resolved');
  const validationValue = signal<OccurrenceValidationResponse | undefined>(
    undefined,
  );
  const occurrences = signal<Occurrence[]>([]);
  const publicationLoading = signal(false);

  beforeEach(async () => {
    validate.mockReset();
    publish.mockReset();
    publish.mockResolvedValue(true);
    unpublish.mockReset();
    unpublish.mockResolvedValue(true);
    reload.mockReset();
    reload.mockImplementation(() => {
      occurrencesStatus.set('reloading');
      return true;
    });
    clearValidationResult.mockReset();
    clearValidationResult.mockImplementation(
      (result: OccurrenceValidationResponse | undefined) => {
        validationValue.set(result);
        validationStatus.set('local');
      },
    );
    validationStatus.set('idle');
    occurrencesStatus.set('resolved');
    validationValue.set(undefined);
    publicationLoading.set(false);
    occurrences.set([
      occurrence('draft-id', SubmissionStatus.DRAFT),
      occurrence('review-id', SubmissionStatus.IN_REVIEW),
    ]);

    await TestBed.configureTestingModule({
      imports: [SubmittedOccurrencesComponent],
      providers: [
        provideRouter([]),
        {
          provide: SpeciesLookupService,
          useValue: { load: async () => undefined, species: () => null },
        },
        {
          provide: UserProfileService,
          useValue: { profileResource: { status: signal('idle') } },
        },
        {
          provide: UserOccurrencesService,
          useValue: {
            resource: {
              value: occurrences,
              status: occurrencesStatus,
              reload,
            },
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
        {
          provide: OccurrencePublicationService,
          useValue: {
            isLoading: publicationLoading,
            publish,
            unpublish,
            canPublish: (occurrence: Occurrence) => {
              const publishableStatuses = new Set<SubmissionStatus>([
                SubmissionStatus.GEO_CONTINENT_VERIFIED,
                SubmissionStatus.GEO_COUNTRY_VERIFIED,
                SubmissionStatus.GEO_REGION_VERIFIED,
                SubmissionStatus.GEO_LOCALITY_VERIFIED,
                SubmissionStatus.VERIFIED,
              ]);

              return (
                !occurrence.is_visible &&
                publishableStatuses.has(occurrence.status)
              );
            },
            isPublishing: () => false,
            isUnpublishing: () => false,
            hasPublishError: () => false,
            hasUnpublishError: () => false,
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(SubmittedOccurrencesComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  function rows(): HTMLAnchorElement[] {
    return Array.from(fixture.nativeElement.querySelectorAll('a.sighting-row'));
  }

  function tags(): (string | undefined)[] {
    return Array.from<HTMLElement>(
      fixture.nativeElement.querySelectorAll('sighting-tag'),
    ).map((tag) => tag.textContent?.trim());
  }

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('links every sighting to its detail page', () => {
    const links = rows().map((row) => row.getAttribute('href'));

    expect(links).toEqual(['/sightings/draft-id', '/sightings/review-id']);
  });

  it('shows one list, newest first, whatever a sighting needs', () => {
    occurrences.set([
      {
        ...occurrence('buzzard', SubmissionStatus.REJECTED),
        observed_at: '2026-08-10T08:00:00Z',
      },
      {
        ...occurrence('fox', SubmissionStatus.VERIFIED, true),
        observed_at: '2026-08-12T08:00:00Z',
      },
      {
        ...occurrence('badger', SubmissionStatus.DRAFT),
        observed_at: '2026-08-11T08:00:00Z',
      },
    ]);
    fixture.detectChanges();

    expect(rows().map((row) => row.getAttribute('href'))).toEqual([
      '/sightings/fox',
      '/sightings/badger',
      '/sightings/buzzard',
    ]);
    expect(tags()).toEqual(['Verified', 'Not checked', 'Needs a fix']);
    expect(fixture.nativeElement.querySelector('h2')).toBeNull();
  });

  it('says when it was and how many there were', () => {
    occurrences.set([
      {
        ...occurrence('crane', SubmissionStatus.VERIFIED),
        quantity_estimate: 'flock',
        time_start: '12:00:00',
        time_end: '18:00:00',
      },
    ]);
    fixture.detectChanges();

    expect(rows()[0].textContent?.replace(/\s+/g, ' ')).toContain(
      'Aug 19, 2026, afternoon · A flock',
    );
  });

  it('asks to name a sighting without a name', () => {
    occurrences.set([
      { ...occurrence('who', SubmissionStatus.DRAFT), submitted_name: '' },
    ]);
    fixture.detectChanges();

    expect(rows()[0].textContent).toContain('Not named yet');
    expect(tags()).toEqual(['To name']);
  });

  it('reloads occurrences after validation resolves', () => {
    validationStatus.set('resolved');
    TestBed.tick();

    expect(reload).toHaveBeenCalledOnce();
  });

  it('clears the validation result after the occurrence reload resolves', () => {
    occurrences.set([occurrence('draft-id', SubmissionStatus.DRAFT)]);
    validationValue.set(validationResponse('draft-id'));
    validationStatus.set('resolved');
    TestBed.tick();
    fixture.detectChanges();

    expect(reload).toHaveBeenCalledOnce();
    expect(clearValidationResult).not.toHaveBeenCalled();
    expect(
      fixture.nativeElement.querySelector('sighting-tag').textContent,
    ).toContain('Verified');

    occurrences.set([occurrence('draft-id', SubmissionStatus.NAME_VERIFIED)]);
    occurrencesStatus.set('resolved');
    TestBed.tick();
    fixture.detectChanges();

    expect(clearValidationResult).toHaveBeenCalledOnce();
    expect(clearValidationResult).toHaveBeenCalledWith(undefined);
    expect(
      fixture.nativeElement.querySelector('sighting-tag').textContent,
    ).toContain('Checking');
  });
});

function occurrence(
  id: string,
  status: SubmissionStatus,
  isVisible = false,
): Occurrence {
  return {
    id,
    author: { id: 'scout-id', nickname: 'Scout', image: '', role: 'user' },
    submitted_name: 'Red fox',
    description: 'Seen near the forest edge',
    confidence: 90,
    observed_at: '2026-08-19T08:00:00Z',
    status,
    is_visible: isVisible,
    kingdom: 'Animalia',
    detection_method: 'visual',
    evidence_type: 'photo',
    coordinates: { latitude: 52.52, longitude: 13.405 },
  };
}

function validationResponse(id: string): OccurrenceValidationResponse {
  return {
    id,
    status: SubmissionStatus.GEO_CONTINENT_VERIFIED,
    validation: {
      has_specific_name: true,
      has_valid_continent: true,
      has_valid_country: null,
      has_valid_region: null,
      has_valid_locality: null,
    },
  };
}
