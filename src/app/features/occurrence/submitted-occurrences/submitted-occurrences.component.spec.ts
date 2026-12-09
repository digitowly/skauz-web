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

  function groups(): { title: string; ids: string[] }[] {
    return Array.from<HTMLElement>(
      fixture.nativeElement.querySelectorAll('.sighting-group'),
    ).map((group) => ({
      title: (group.querySelector('h2')?.textContent ?? '').replace(/\s+/g, ' ').trim(),
      ids: Array.from(group.querySelectorAll('a.sighting-row')).map(
        (row) => row.getAttribute('href')?.split('/').pop() ?? '',
      ),
    }));
  }

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('links every sighting to its detail page', () => {
    const links = rows().map((row) => row.getAttribute('href'));

    expect(links).toEqual(['/sightings/draft-id', '/sightings/review-id']);
  });

  it('puts rejected and unchecked sightings under Needs you and keeps their order', () => {
    occurrences.set([
      occurrence('fox', SubmissionStatus.VERIFIED, true),
      occurrence('buzzard', SubmissionStatus.REJECTED),
      occurrence('heron', SubmissionStatus.VERIFIED),
      occurrence('badger', SubmissionStatus.DRAFT),
    ]);
    fixture.detectChanges();

    const [needsYou, all] = groups();
    expect(needsYou.title).toBe('Needs you · 2');
    expect(needsYou.ids).toEqual(['buzzard', 'badger']);
    expect(all.title).toBe('All sightings');
    expect(all.ids).toEqual(['fox', 'heron']);
  });

  it('leaves out a group with nothing in it', () => {
    occurrences.set([occurrence('fox', SubmissionStatus.VERIFIED, true)]);
    fixture.detectChanges();

    expect(groups().map((group) => group.title)).toEqual(['All sightings']);
  });

  it('labels each sighting with what it needs from its observer', () => {
    occurrences.set([
      occurrence('a', SubmissionStatus.DRAFT),
      occurrence('b', SubmissionStatus.IN_REVIEW),
      occurrence('c', SubmissionStatus.NAME_VERIFIED),
      occurrence('d', SubmissionStatus.REJECTED),
      occurrence('e', SubmissionStatus.DELETED),
      occurrence('f', SubmissionStatus.UNKNOWN),
      occurrence('g', SubmissionStatus.VERIFIED, true),
      occurrence('h', SubmissionStatus.GEO_COUNTRY_VERIFIED),
    ]);
    fixture.detectChanges();

    const pills = Array.from<HTMLElement>(
      fixture.nativeElement.querySelectorAll('.status-pill'),
    ).map((pill) => [pill.textContent?.trim(), pill.className.split('--')[1]]);
    expect(pills).toEqual([
      ['Not checked', 'warning'],
      ['Needs a fix', 'danger'],
      ['Checking', 'info'],
      ['Checking', 'info'],
      ['Unavailable', 'quiet'],
      ['Unavailable', 'quiet'],
      ['Public', 'public'],
      ['Private', 'private'],
    ]);
  });

  it('shows the scientific name only once verification resolved it', () => {
    occurrences.set([
      { ...occurrence('fox', SubmissionStatus.VERIFIED), scientific_name: 'Vulpes vulpes' },
      occurrence('badger', SubmissionStatus.DRAFT),
    ]);
    fixture.detectChanges();

    const names = Array.from<HTMLElement>(
      fixture.nativeElement.querySelectorAll('.sighting-scientific'),
    ).map((name) => name.textContent?.trim());
    expect(names).toEqual(['Vulpes vulpes']);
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
      fixture.nativeElement.querySelector('.status-pill').textContent,
    ).toContain('Private');

    occurrences.set([occurrence('draft-id', SubmissionStatus.NAME_VERIFIED)]);
    occurrencesStatus.set('resolved');
    TestBed.tick();
    fixture.detectChanges();

    expect(clearValidationResult).toHaveBeenCalledOnce();
    expect(clearValidationResult).toHaveBeenCalledWith(undefined);
    expect(
      fixture.nativeElement.querySelector('.status-pill').textContent,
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
