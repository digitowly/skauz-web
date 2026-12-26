import { describe, beforeEach, afterEach, it, expect, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import {
  provideZonelessChangeDetection,
  signal,
  WritableSignal,
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { of, Observable } from 'rxjs';

import { LogOccurrenceModalComponent } from './log-occurrence-modal.component';
import { OccurrenceService } from '../../../services/occurrence/occurrence.service';
import { UserLocationService } from '../../../services/user/user-location/user-location.service';
import { UserProfileService } from '../../../services/user/user-data/user-profile.service';
import { SpeciesAutosuggestService } from '../../../services/forms/species-autosuggest/species-autosuggest.service';
import { ModalService } from '../../../services/modal/modal.service';
import { UserOccurrencesService } from '../../../services/occurrence/user-occurrences/user-occurrences.service';
import { UserOccurrenceRequest } from '../../../services/occurrence/occurrence.model';
import { SubmissionState } from '../../../features/species-resource/species-resource.model';

const MODAL_ID = 'test-modal';
const TAWNY_OWL = { label: 'Tawny owl', value: '2497513', icon: '' };
const MOCK_COORD = { latitude: 53.5511, longitude: 9.9937 };

describe('LogOccurrenceModalComponent', () => {
  let component: LogOccurrenceModalComponent;
  let fixture: ComponentFixture<LogOccurrenceModalComponent>;

  let submissionState: ReturnType<typeof signal<SubmissionState>>;
  let userValue: ReturnType<typeof signal<object | null>>;
  let mockOccurrenceService: {
    submissionState: typeof submissionState;
    submit: ReturnType<typeof vi.fn>;
    reset: ReturnType<typeof vi.fn>;
  };
  let mockModalService: {
    blockPage: () => () => void;
    hasOpenModal: ReturnType<typeof signal<boolean>>;
    isOpen: ReturnType<typeof vi.fn>;
    open: ReturnType<typeof vi.fn>;
    close: ReturnType<typeof vi.fn>;
  };
  let mockSpeciesAutosuggestService: {
    speciesEntries: ReturnType<typeof signal<never[]>>;
    onChange: ReturnType<typeof vi.fn>;
  };
  let getLocation: ReturnType<typeof vi.fn>;
  let mockUserProfileService: {
    profileResource: {
      value: typeof userValue;
      status: ReturnType<typeof signal<string>>;
      reload: ReturnType<typeof vi.fn>;
    };
  };
  let mockUserOccurrencesService: {
    resource: {
      reload: ReturnType<typeof vi.fn>;
    };
  };

  beforeEach(async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ data: [] }),
      }),
    );

    submissionState = signal<SubmissionState>(SubmissionState.INITIAL);
    userValue = signal<object | null>(null);

    mockOccurrenceService = {
      submissionState,
      submit: vi.fn().mockReturnValue(of(undefined)),
      reset: vi.fn(),
    };

    getLocation = vi.fn();

    mockModalService = {
      blockPage: () => () => undefined,
      hasOpenModal: signal(false),
      isOpen: vi.fn().mockReturnValue(false),
      open: vi.fn(),
      close: vi.fn(),
    };

    mockSpeciesAutosuggestService = {
      speciesEntries: signal([]),
      onChange: vi.fn(),
    };

    mockUserProfileService = {
      profileResource: {
        value: userValue,
        status: signal('resolved'),
        reload: vi.fn(),
      },
    };

    mockUserOccurrencesService = {
      resource: {
        reload: vi.fn(),
      },
    };

    await TestBed.configureTestingModule({
      imports: [LogOccurrenceModalComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: OccurrenceService, useValue: mockOccurrenceService },
        {
          provide: UserLocationService,
          useValue: {
            coordinate: signal(MOCK_COORD),
            isValid: signal(true),
            isApproximate: signal(false),
            getLocation,
          },
        },
        {
          provide: UserProfileService,
          useValue: mockUserProfileService,
        },
        {
          provide: UserOccurrencesService,
          useValue: mockUserOccurrencesService,
        },
        {
          provide: SpeciesAutosuggestService,
          useValue: mockSpeciesAutosuggestService,
        },
        { provide: ModalService, useValue: mockModalService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(LogOccurrenceModalComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('modalId', MODAL_ID);
    await fixture.whenStable();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("starts with the animal of the page it's opened from", async () => {
    mockModalService.isOpen.mockReturnValue(true);
    const opened = TestBed.createComponent(LogOccurrenceModalComponent);
    opened.componentRef.setInput('modalId', MODAL_ID);
    opened.componentRef.setInput('animal', {
      id: 492,
      name: 'Tawny owl',
      binomial_name: 'Strix aluco',
      taxonKey: '2497513',
      thumbnail: '',
    });
    await opened.whenStable();

    const form = opened.componentInstance as any;
    expect(form.occurrenceForm.name().value()).toBe('Tawny owl');
    expect(form.taxonKey()).toBe('2497513');
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('when opened', () => {
    async function open() {
      mockModalService.isOpen.mockReturnValue(true);
      userValue.set({ nickname: 'user' });
      fixture = TestBed.createComponent(LogOccurrenceModalComponent);
      component = fixture.componentInstance;
      fixture.componentRef.setInput('modalId', MODAL_ID);
      await fixture.whenStable();
    }

    const shown = (id: string) =>
      document.querySelector<HTMLSelectElement>(`#${id}`)?.value;

    it('asks for the location, which other pages may not have done', async () => {
      expect(getLocation).not.toHaveBeenCalled();
      await open();
      expect(getLocation).toHaveBeenCalled();
    });

    it('shows the choices it would save in the dropdowns', async () => {
      await open();
      expect(shown('detection_type')).toBe(component.detectionType());
      expect(shown('evidence_type')).toBe(component.evidenceType());
    });

    it('shows no evidence after switching away from visual and back', async () => {
      await open();
      component.setDetectionType({
        target: { value: 'auditory' },
      } as unknown as Event);
      await fixture.whenStable();
      component.setDetectionType({
        target: { value: 'visual' },
      } as unknown as Event);
      await fixture.whenStable();
      expect(shown('detection_type')).toBe('visual');
      expect(shown('evidence_type')).toBe('none');
    });
  });

  describe('isSubmittable', () => {
    it('is false initially', () => {
      expect(component.isSubmittable()).toBe(false);
    });

    it('is false when not logged in even with name and description filled', () => {
      component.occurrenceForm.name().value.set('Tawny owl');
      component.occurrenceForm.description().value.set('Saw it at night.');
      expect(component.isSubmittable()).toBe(false);
    });

    it('is false when logged in but name is empty', () => {
      userValue.set({ nickname: 'user' });
      component.occurrenceForm.description().value.set('Saw it at night.');
      expect(component.isSubmittable()).toBe(false);
    });

    it('is false when logged in but description is empty', () => {
      userValue.set({ nickname: 'user' });
      component.occurrenceForm.name().value.set('Tawny owl');
      expect(component.isSubmittable()).toBe(false);
    });

    it('is true when logged in with name and description filled', () => {
      userValue.set({ nickname: 'user' });
      component.occurrenceForm.name().value.set('Tawny owl');
      component.occurrenceForm.description().value.set('Saw it at night.');
      expect(component.isSubmittable()).toBe(true);
    });

    it('is false while state is loading', () => {
      userValue.set({ nickname: 'user' });
      component.occurrenceForm.name().value.set('Tawny owl');
      component.occurrenceForm.description().value.set('Saw it at night.');
      submissionState.set(SubmissionState.LOADING);
      expect(component.isSubmittable()).toBe(false);
    });

    it('is false while state is success', () => {
      userValue.set({ nickname: 'user' });
      component.occurrenceForm.name().value.set('Tawny owl');
      component.occurrenceForm.description().value.set('Saw it at night.');
      submissionState.set(SubmissionState.SUCCESS);
      expect(component.isSubmittable()).toBe(false);
    });

    it('is true when state is error (allows retry)', () => {
      userValue.set({ nickname: 'user' });
      component.occurrenceForm.name().value.set('Tawny owl');
      component.occurrenceForm.description().value.set('Saw it at night.');
      submissionState.set(SubmissionState.ERROR);
      expect(component.isSubmittable()).toBe(true);
    });
  });

  it('preserves the draft but prevents submission while location is interrupted', async () => {
    const location = TestBed.inject(UserLocationService);
    userValue.set({ nickname: 'user' });
    (location.isValid as WritableSignal<boolean>).set(false);
    component.occurrenceForm.name().value.set('Owl');
    component.occurrenceForm.description().value.set('In a tree');
    await component.onSubmit();
    expect(component.isSubmittable()).toBe(false);
    expect(mockOccurrenceService.submit).not.toHaveBeenCalled();
    expect(component.occurrenceForm.name().value()).toBe('Owl');
    (location.isValid as WritableSignal<boolean>).set(true);
    expect(component.isSubmittable()).toBe(true);
  });

  it('allows submission with an approximate location and flags it', async () => {
    const location = TestBed.inject(UserLocationService);
    userValue.set({ nickname: 'user' });
    (location.isApproximate as WritableSignal<boolean>).set(true);
    component.occurrenceForm.name().value.set('Owl');
    component.occurrenceForm.description().value.set('In a tree');
    expect(component.isLocationApproximate()).toBe(true);
    expect(component.isSubmittable()).toBe(true);
  });

  describe('locationLabel', () => {
    it('formats coordinates to 4 decimal places', () => {
      expect(component.locationLabel()).toBe('53.5511, 9.9937');
    });
  });

  describe('confidenceLabel', () => {
    it('shows 50% by default', () => {
      expect(component.confidenceLabel()).toBe('50%');
    });

    it('updates when confidence changes', () => {
      component.confidence.set(0.75);
      expect(component.confidenceLabel()).toBe('75%');
    });
  });

  describe('setConfidence', () => {
    it('updates confidence from an input event', () => {
      const event = { target: { value: '0.8' } } as unknown as Event;
      component.setConfidence(event);
      expect(component.confidence()).toBe(0.8);
    });
  });

  describe('setDetectionType', () => {
    it('updates detectionType from a select event', () => {
      const event = { target: { value: 'camera_trap' } } as unknown as Event;
      component.setDetectionType(event);
      expect(component.detectionType()).toBe('camera_trap');
    });

    it('sets evidence type to none when non-visual is selected', () => {
      component.evidenceType.set('track');
      const event = { target: { value: 'camera_trap' } } as unknown as Event;

      component.setDetectionType(event);

      expect(component.evidenceType()).toBe('none');
    });
  });

  describe('setEvidenceType', () => {
    it('updates evidenceType from a select event', () => {
      const event = { target: { value: 'feather' } } as unknown as Event;
      component.setEvidenceType(event);
      expect(component.evidenceType()).toBe('feather');
    });
  });

  describe('setDate', () => {
    it('updates observationDate from an input event', () => {
      const event = { target: { value: '2026-04-08' } } as unknown as Event;
      component.setDate(event);
      expect(component.observationDate()).toBe('2026-04-08');
    });
  });

  describe('setTimeStart', () => {
    it('updates timeStart from an input event', () => {
      const event = { target: { value: '09:30' } } as unknown as Event;
      component.setTimeStart(event);
      expect(component.timeStart()).toBe('09:30');
    });
  });

  describe('setTimeEnd', () => {
    it('updates timeEnd from an input event', () => {
      const event = { target: { value: '10:00' } } as unknown as Event;
      component.setTimeEnd(event);
      expect(component.timeEnd()).toBe('10:00');
    });
  });

  describe('onAutoSuggestChange', () => {
    it('delegates to speciesAutosuggestService.onChange', () => {
      component.onAutoSuggestChange('owl');
      expect(mockSpeciesAutosuggestService.onChange).toHaveBeenCalledWith(
        'owl',
      );
    });

    it('updates the form name field', () => {
      component.onAutoSuggestChange('owl');
      expect(component.occurrenceForm.name().value()).toBe('owl');
    });
  });

  describe('onAutoSuggestSelect', () => {
    it('sets the form name to the entry label', () => {
      component.onAutoSuggestSelect(TAWNY_OWL);
      expect(component.occurrenceForm.name().value()).toBe('Tawny owl');
    });
  });

  describe('onSubmit', () => {
    it('does nothing when the form is not submittable', async () => {
      await component.onSubmit();
      expect(mockOccurrenceService.submit).not.toHaveBeenCalled();
    });

    it('calls submit with the correct name, description, confidence, and coordinates', async () => {
      userValue.set({ nickname: 'user' });
      component.onAutoSuggestSelect(TAWNY_OWL);
      component.occurrenceForm.description().value.set('Saw it at night.');
      component.confidence.set(0.9);

      await component.onSubmit();

      expect(mockOccurrenceService.submit).toHaveBeenCalledWith(
        expect.objectContaining<Partial<UserOccurrenceRequest>>({
          name: 'Tawny owl',
          taxon_key: '2497513',
          description: 'Saw it at night.',
          detection_method: 'visual',
          evidence_type: 'none',
          life_stage: 'unknown',
          confidence: 0.9,
          coordinates: {
            latitude: MOCK_COORD.latitude,
            longitude: MOCK_COORD.longitude,
          },
        }),
      );
    });

    it('omits taxon_key when no suggestion is selected', async () => {
      userValue.set({ nickname: 'user' });
      component.onAutoSuggestChange('Mystery owl');
      component.occurrenceForm.description().value.set('Saw it at night.');

      await component.onSubmit();

      const payload = mockOccurrenceService.submit.mock
        .calls[0][0] as UserOccurrenceRequest;
      expect(payload.name).toBe('Mystery owl');
      expect(payload).not.toHaveProperty('taxon_key');
    });

    it('submits selected detection type value', async () => {
      userValue.set({ nickname: 'user' });
      component.occurrenceForm.name().value.set('Tawny owl');
      component.occurrenceForm.description().value.set('Saw it at night.');
      component.detectionType.set('edna');
      component.evidenceType.set('burrow');

      await component.onSubmit();

      expect(mockOccurrenceService.submit).toHaveBeenCalledWith(
        expect.objectContaining<Partial<UserOccurrenceRequest>>({
          detection_method: 'edna',
          evidence_type: 'none',
        }),
      );
    });

    it('submits selected evidence type value', async () => {
      userValue.set({ nickname: 'user' });
      component.occurrenceForm.name().value.set('Tawny owl');
      component.occurrenceForm.description().value.set('Saw it at night.');
      component.detectionType.set('visual');
      component.evidenceType.set('burrow');

      await component.onSubmit();

      expect(mockOccurrenceService.submit).toHaveBeenCalledWith(
        expect.objectContaining<Partial<UserOccurrenceRequest>>({
          evidence_type: 'burrow',
        }),
      );
    });

    it('submits none evidence type when visual detection is selected', async () => {
      userValue.set({ nickname: 'user' });
      component.occurrenceForm.name().value.set('Tawny owl');
      component.occurrenceForm.description().value.set('Saw it at night.');
      component.detectionType.set('visual');
      component.evidenceType.set('none');

      await component.onSubmit();

      expect(mockOccurrenceService.submit).toHaveBeenCalledWith(
        expect.objectContaining<Partial<UserOccurrenceRequest>>({
          detection_method: 'visual',
          evidence_type: 'none',
        }),
      );
    });

    it('sends date and observed_at as ISO strings, but time_start and time_end as naive time strings', async () => {
      userValue.set({ nickname: 'user' });
      component.occurrenceForm.name().value.set('Tawny owl');
      component.occurrenceForm.description().value.set('Saw it at night.');
      component.observationDate.set('2026-04-08');
      component.timeStart.set('20:00');
      component.timeEnd.set('20:15');

      await component.onSubmit();

      const payload = mockOccurrenceService.submit.mock
        .calls[0][0] as UserOccurrenceRequest;
      expect(payload.observed_at).toBe(
        new Date('2026-04-08T20:00:00').toISOString(),
      );
      expect(payload.time_start).toBe('20:00:00');
      expect(payload.time_end).toBe('20:15:00');
    });

    it('schedules close after 1500 ms on success', async () => {
      vi.useFakeTimers();
      try {
        userValue.set({ nickname: 'user' });
        component.occurrenceForm.name().value.set('Tawny owl');
        component.occurrenceForm.description().value.set('Saw it at night.');

        await component.onSubmit();

        expect(mockModalService.close).not.toHaveBeenCalled();
        vi.advanceTimersByTime(1500);
        expect(mockModalService.close).toHaveBeenCalledWith(MODAL_ID);
      } finally {
        vi.useRealTimers();
      }
    });

    it('reloads profile and occurrences after successful submit', async () => {
      userValue.set({ nickname: 'user' });
      component.occurrenceForm.name().value.set('Tawny owl');
      component.occurrenceForm.description().value.set('Saw it at night.');
      const occurrenceLoggedSpy = vi.spyOn(component.occurrenceLogged, 'emit');

      await component.onSubmit();

      expect(
        mockUserProfileService.profileResource.reload,
      ).toHaveBeenCalledOnce();
      expect(mockUserOccurrencesService.resource.reload).toHaveBeenCalledOnce();
      expect(occurrenceLoggedSpy).toHaveBeenCalledOnce();
    });

    it('does not propagate errors when the service observable errors', async () => {
      mockOccurrenceService.submit.mockReturnValue(
        new Observable((s) => s.error(new Error('network error'))),
      );
      userValue.set({ nickname: 'user' });
      component.occurrenceForm.name().value.set('Tawny owl');
      component.occurrenceForm.description().value.set('Saw it at night.');

      await expect(component.onSubmit()).resolves.toBeUndefined();
      expect(
        mockUserProfileService.profileResource.reload,
      ).not.toHaveBeenCalled();
      expect(mockUserOccurrencesService.resource.reload).not.toHaveBeenCalled();
    });
  });

  describe('close', () => {
    it('closes the modal via ModalService', () => {
      component.close();
      expect(mockModalService.close).toHaveBeenCalledWith(MODAL_ID);
    });

    it('emits the handleClose output', () => {
      const emitSpy = vi.spyOn(component.handleClose, 'emit');
      component.close();
      expect(emitSpy).toHaveBeenCalled();
    });

    it('calls occurrenceService.reset', () => {
      component.close();
      expect(mockOccurrenceService.reset).toHaveBeenCalled();
    });

    it('clears the name field', () => {
      component.occurrenceForm.name().value.set('Tawny owl');
      component.close();
      expect(component.occurrenceForm.name().value()).toBe('');
    });

    it('clears the description field', () => {
      component.occurrenceForm.description().value.set('Saw it at night.');
      component.close();
      expect(component.occurrenceForm.description().value()).toBe('');
    });

    it('resets confidence to 0.5', () => {
      component.confidence.set(0.9);
      component.close();
      expect(component.confidence()).toBe(0.5);
    });

    it('resets observationDate to today', () => {
      const today = new Date().toISOString().slice(0, 10);
      component.observationDate.set('2020-01-01');
      component.close();
      expect(component.observationDate()).toBe(today);
    });

    it('resets timeStart to a valid HH:MM string', () => {
      component.timeStart.set('00:00');
      component.close();
      expect(component.timeStart()).toMatch(/^\d{2}:\d{2}$/);
    });

    it('resets timeEnd to a valid HH:MM string', () => {
      component.timeEnd.set('00:00');
      component.close();
      expect(component.timeEnd()).toMatch(/^\d{2}:\d{2}$/);
    });
  });
});
