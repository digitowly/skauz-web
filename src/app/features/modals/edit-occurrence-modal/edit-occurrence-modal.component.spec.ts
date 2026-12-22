import { HttpErrorResponse } from '@angular/common/http';
import { provideZonelessChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SpeciesAutosuggestService } from '../../../services/forms/species-autosuggest/species-autosuggest.service';
import { ModalService } from '../../../services/modal/modal.service';
import {
  Occurrence,
  SubmissionStatus,
} from '../../../services/occurrence/occurrence.model';
import { OccurrenceService } from '../../../services/occurrence/occurrence.service';
import { EditImpact } from '../../../services/occurrence/occurrence-edit/occurrence-edit';
import {
  EditOccurrenceModalComponent,
  EditPhase,
} from './edit-occurrence-modal.component';

const MODAL_ID = 'edit-occurrence';

function occurrence(overrides: Partial<Occurrence> = {}): Occurrence {
  return {
    id: 'occ-1',
    author: { id: 'u', nickname: 'Scout', image: '', role: 'novice' },
    submitted_name: 'Red fox',
    description: 'Near the forest edge',
    confidence: 0.9,
    observed_at: new Date(2026, 7, 19, 8, 0).toISOString(),
    status: SubmissionStatus.VERIFIED,
    is_visible: true,
    kingdom: 'Animalia',
    detection_method: 'visual',
    evidence_type: 'none',
    quantity_estimate: 'single',
    sex: 'female',
    behavior: 'foraging',
    time_start: '08:00:00',
    time_end: '08:20:00',
    coordinates: { latitude: 52.52, longitude: 13.405 },
    ...overrides,
  };
}

function inputEvent(value: string): Event {
  return { target: { value } } as unknown as Event;
}

describe('EditOccurrenceModalComponent', () => {
  let fixture: ComponentFixture<EditOccurrenceModalComponent>;
  let component: EditOccurrenceModalComponent;
  let modals: ModalService;
  const update = vi.fn();
  const remove = vi.fn();
  const onSpeciesChange = vi.fn();

  beforeEach(async () => {
    update.mockReset();
    remove.mockReset();
    onSpeciesChange.mockReset();

    await TestBed.configureTestingModule({
      imports: [EditOccurrenceModalComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        {
          provide: OccurrenceService,
          useValue: { update, delete: remove },
        },
        {
          provide: SpeciesAutosuggestService,
          useValue: { speciesEntries: signal([]), onChange: onSpeciesChange },
        },
      ],
    }).compileComponents();

    modals = TestBed.inject(ModalService);
    await open(occurrence());
  });

  afterEach(() => {
    modals.close(MODAL_ID);
    fixture.destroy();
  });

  async function open(value: Occurrence) {
    fixture?.destroy();
    fixture = TestBed.createComponent(EditOccurrenceModalComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('modalId', MODAL_ID);
    fixture.componentRef.setInput('occurrence', value);
    modals.open(MODAL_ID);
    await fixture.whenStable();
  }

  function query(selector: string): HTMLElement | null {
    return document.body.querySelector(selector);
  }

  it('starts from the saved sighting with nothing to save', () => {
    expect(component.form().name).toBe('Red fox');
    expect(component.form().timeEnd).toBe('08:20');
    expect(component.impact()).toBe(EditImpact.NO_CHANGES);
    expect(component.canSave()).toBe(false);
    expect(component.confidenceLabel()).toBe('90%');
    expect(component.locationLabel()).toBe('52.5200, 13.4050');
  });

  it('shows the saved choices in the dropdowns', async () => {
    const shown = (id: string) => (query(`#${id}`) as HTMLSelectElement).value;

    await open(
      occurrence({ evidence_type: 'feather', quantity_estimate: 'single' }),
    );
    expect(shown('evidence_type')).toBe('feather');
    expect(shown('sex')).toBe('female');

    await open(
      occurrence({ detection_method: 'auditory', quantity_estimate: 'pair' }),
    );
    expect(shown('detection_type')).toBe('auditory');
    expect(shown('quantity')).toBe('pair');
  });

  it('asks for a cleared date and a possible time range before saving', async () => {
    const issue = () =>
      query('[data-test-id="edit-occurrence-issue"]')?.textContent;

    component.updateFrom('date', inputEvent(''));
    await fixture.whenStable();
    expect(issue()).toContain('Enter a date');
    expect(component.canSave()).toBe(false);

    component.update({ date: '2026-08-19', timeStart: '09:00' });
    await fixture.whenStable();
    expect(issue()).toContain('must not be before');
    expect(component.canSave()).toBe(false);

    component.update({ timeEnd: '09:30' });
    await fixture.whenStable();
    expect(issue()).toBeUndefined();
    expect(component.canSave()).toBe(true);
  });

  it('keeps checks for detail changes', async () => {
    component.updateFrom('behavior', inputEvent('Resting'));
    component.updateFrom('confidence', inputEvent('0.4'));
    await fixture.whenStable();

    expect(component.form().confidence).toBe(0.4);
    expect(component.impact()).toBe(EditImpact.DETAILS_ONLY);
    expect(component.sendsBackToCheck()).toBe(false);
    expect(query('[data-test-id="edit-occurrence-save"]')?.textContent).toContain(
      'Save changes',
    );
  });

  it('re-submits a sighting with a new species or place', async () => {
    onSpeciesChangeAndSelect();
    await fixture.whenStable();

    expect(onSpeciesChange).toHaveBeenCalledWith('Badg');
    expect(component.form().name).toBe('Badger');
    expect(component.impact()).toBe(EditImpact.RECHECK_AND_HIDE);
    expect(query('[data-test-id="edit-occurrence-save"]')?.textContent).toContain(
      'Save and re-submit',
    );

    component.onAutoSuggestChange('Red fox');
    component.moveTo({ latitude: 1, longitude: 2 });
    expect(component.impact()).toBe(EditImpact.RECHECK_AND_HIDE);
  });

  function onSpeciesChangeAndSelect() {
    component.onAutoSuggestChange('Badg');
    component.onAutoSuggestSelect({ label: 'Badger', value: '1', icon: '' });
  }

  it('cannot save a blank name', () => {
    component.onAutoSuggestChange(' ');

    expect(component.canSave()).toBe(false);
  });

  it('shows why a rejected sighting needs a new species or place', async () => {
    await open(occurrence({ status: SubmissionStatus.REJECTED }));

    expect(component.isRejected()).toBe(true);
    expect(query('[role="note"]')?.textContent).toContain("didn't pass");
  });

  it('saves only the changes and closes', async () => {
    const updated = occurrence({ behavior: 'Resting' });
    update.mockReturnValue(of(updated));
    const saved = vi.fn();
    component.saved.subscribe(saved);
    component.update({ behavior: 'Resting' });

    await component.save();

    expect(update).toHaveBeenCalledWith('occ-1', { behavior: 'Resting' });
    expect(saved).toHaveBeenCalledWith(updated);
    expect(modals.isOpen(MODAL_ID)).toBe(false);
  });

  it('does nothing without changes', async () => {
    await component.save();

    expect(update).not.toHaveBeenCalled();
  });

  it('reports a running check and clears it on the next edit', async () => {
    update.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 409 })),
    );
    component.update({ behavior: 'Resting' });

    await component.save();
    expect(component.phase()).toBe(EditPhase.CHECK_RUNNING);
    expect(modals.isOpen(MODAL_ID)).toBe(true);

    component.update({ behavior: 'Sleeping' });
    expect(component.phase()).toBe(EditPhase.EDITING);
  });

  it('lets a failed save be retried', async () => {
    update.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 400 })),
    );
    component.update({ timeEnd: '09:00' });

    await component.save();

    expect(component.phase()).toBe(EditPhase.SAVE_FAILED);
    expect(component.canSave()).toBe(true);
  });

  it('asks before deleting and can step back', async () => {
    query('[data-test-id="edit-occurrence-delete"]')?.click();
    await fixture.whenStable();

    expect(component.phase()).toBe(EditPhase.CONFIRMING_DELETE);
    expect(query('[role="alertdialog"]')?.textContent).toContain(
      'Delete this sighting?',
    );

    component.cancelDelete();
    expect(component.phase()).toBe(EditPhase.EDITING);
  });

  it('deletes the sighting and closes', async () => {
    remove.mockReturnValue(of(undefined));
    const deleted = vi.fn();
    component.deleted.subscribe(deleted);
    component.askToDelete();

    await component.delete();

    expect(remove).toHaveBeenCalledWith('occ-1');
    expect(deleted).toHaveBeenCalled();
    expect(modals.isOpen(MODAL_ID)).toBe(false);
  });

  it('keeps the sighting when the delete fails', async () => {
    remove.mockReturnValue(throwError(() => new Error('offline')));

    await component.delete();

    expect(component.phase()).toBe(EditPhase.DELETE_FAILED);
    component.update({ behavior: '' });
    expect(component.phase()).toBe(EditPhase.EDITING);
  });

  it('starts over each time it opens', async () => {
    component.update({ behavior: 'Resting' });
    modals.close(MODAL_ID);
    await fixture.whenStable();

    modals.open(MODAL_ID);
    await fixture.whenStable();

    expect(component.form().behavior).toBe('foraging');
  });
});
