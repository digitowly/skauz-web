import { describe, expect, it } from 'vitest';

import { Occurrence, SubmissionStatus } from '../occurrence.model';
import {
  EditImpact,
  EditIssue,
  editChanges,
  editFormFrom,
  editImpact,
  editIssue,
  OccurrenceEditForm,
  sendsBackToCheck,
} from './occurrence-edit';

const observedAt = new Date(2026, 7, 19, 8, 0).toISOString();

function occurrence(overrides: Partial<Occurrence> = {}): Occurrence {
  return {
    id: 'occ-1',
    author: { id: 'u', nickname: 'Scout', image: '', role: 'novice' },
    submitted_name: 'Red fox',
    description: 'Near the forest edge',
    confidence: 0.9,
    observed_at: observedAt,
    status: SubmissionStatus.VERIFIED,
    is_visible: false,
    kingdom: 'Animalia',
    detection_method: 'visual',
    evidence_type: 'camera_trap',
    quantity_estimate: 'pair',
    sex: 'female',
    behavior: 'foraging',
    time_start: '08:00:00',
    time_end: '08:20:00',
    coordinates: { latitude: 52.52, longitude: 13.405 },
    ...overrides,
  };
}

const original = editFormFrom(occurrence());

function edited(changes: Partial<OccurrenceEditForm>): OccurrenceEditForm {
  return { ...original, ...changes };
}

describe('editFormFrom', () => {
  it('starts from the saved sighting in local time', () => {
    expect(original).toEqual({
      name: 'Red fox',
      description: 'Near the forest edge',
      date: '2026-08-19',
      timeStart: '08:00',
      timeEnd: '08:20',
      confidence: 0.9,
      detectionMethod: 'visual',
      evidenceType: 'camera_trap',
      quantity: 'pair',
      sex: 'female',
      behavior: 'foraging',
      coordinates: { latitude: 52.52, longitude: 13.405 },
    });
  });

  it('falls back to the form defaults for missing fields', () => {
    const form = editFormFrom(
      occurrence({
        description: null as unknown as string,
        confidence: null as unknown as number,
        detection_method: '',
        evidence_type: '',
        quantity_estimate: null,
        sex: null,
        behavior: null,
        time_end: 'later',
      }),
    );

    expect(form.description).toBe('');
    expect(form.confidence).toBe(0.5);
    expect(form.detectionMethod).toBe('visual');
    expect(form.evidenceType).toBe('none');
    expect(form.quantity).toBe('single');
    expect(form.sex).toBe('unknown');
    expect(form.behavior).toBe('');
    expect(form.timeEnd).toBe('08:00');
  });

  it('copies the coordinates so moving the pin leaves the original alone', () => {
    const saved = occurrence();
    editFormFrom(saved).coordinates.latitude = 1;

    expect(saved.coordinates.latitude).toBe(52.52);
  });
});

describe('editChanges', () => {
  it('is empty without changes or with only whitespace around text', () => {
    expect(editChanges(original, original)).toEqual({});
    expect(
      editChanges(original, edited({ name: ' Red fox ', behavior: 'foraging ' })),
    ).toEqual({});
  });

  it('sends changed details and clears emptied text', () => {
    expect(
      editChanges(
        original,
        edited({
          description: ' ',
          behavior: 'Resting',
          confidence: 0.6,
          quantity: 'single',
          sex: 'male',
        }),
      ),
    ).toEqual({
      description: null,
      behavior: 'Resting',
      confidence: 0.6,
      quantity_estimate: 'single',
      sex: 'male',
    });
  });

  it('sends sex only for a single animal', () => {
    expect(
      editChanges(original, edited({ quantity: 'flock', sex: 'male' })),
    ).toEqual({ quantity_estimate: 'flock' });
  });

  it('sends no evidence for a non-visual detection', () => {
    expect(
      editChanges(
        original,
        edited({ detectionMethod: 'auditory', evidenceType: 'track' }),
      ),
    ).toEqual({ detection_method: 'auditory', evidence_type: 'none' });
    expect(editChanges(original, edited({ evidenceType: 'track' }))).toEqual({
      evidence_type: 'track',
    });
  });

  it('sends the observation time and the times that moved', () => {
    expect(editChanges(original, edited({ timeStart: '07:30' }))).toEqual({
      observed_at: new Date(2026, 7, 19, 7, 30).toISOString(),
      time_start: '07:30:00',
    });
    expect(editChanges(original, edited({ timeEnd: '09:00' }))).toEqual({
      time_end: '09:00:00',
    });
    expect(editChanges(original, edited({ date: '2026-08-18' }))).toEqual({
      observed_at: new Date(2026, 7, 18, 8, 0).toISOString(),
    });
  });

  it('leaves the observation time out while the date or start time is cleared', () => {
    expect(editChanges(original, edited({ date: '' }))).toEqual({});
    expect(editChanges(original, edited({ timeStart: '' }))).not.toHaveProperty(
      'observed_at',
    );
  });

  it('sends a new name and place', () => {
    expect(
      editChanges(
        original,
        edited({
          name: 'Badger ',
          coordinates: { latitude: 52, longitude: 13 },
        }),
      ),
    ).toEqual({ name: 'Badger', coordinates: { latitude: 52, longitude: 13 } });
  });
});

describe('editIssue', () => {
  it('accepts the saved times and an end at the start', () => {
    expect(editIssue(original, original)).toBeUndefined();
    expect(
      editIssue(original, edited({ timeEnd: '08:00' })),
    ).toBeUndefined();
  });

  it('needs a date and both times', () => {
    for (const cleared of [{ date: '' }, { timeStart: '' }, { timeEnd: '' }]) {
      expect(editIssue(original, edited(cleared))).toBe(EditIssue.WHEN_MISSING);
    }
  });

  it('rejects an end before the start, but only once a time was changed', () => {
    expect(editIssue(original, edited({ timeStart: '09:00' }))).toBe(
      EditIssue.TIMES_REVERSED,
    );
    const reversed = edited({ timeEnd: '07:00' });
    expect(
      editIssue(reversed, { ...reversed, behavior: 'Resting' }),
    ).toBeUndefined();
  });
});

describe('editImpact', () => {
  const verified = { status: SubmissionStatus.VERIFIED, is_visible: false };

  it('reports no changes', () => {
    expect(editImpact(verified, original, original)).toBe(EditImpact.NO_CHANGES);
  });

  it('keeps the checks for detail changes', () => {
    const impact = editImpact(verified, original, edited({ behavior: '' }));

    expect(impact).toBe(EditImpact.DETAILS_ONLY);
    expect(sendsBackToCheck(impact)).toBe(false);
  });

  it('checks a new name or place again', () => {
    const renamed = editImpact(verified, original, edited({ name: 'Badger' }));
    const moved = editImpact(
      verified,
      original,
      edited({ coordinates: { latitude: 1, longitude: 2 } }),
    );

    expect(renamed).toBe(EditImpact.RECHECK);
    expect(moved).toBe(EditImpact.RECHECK);
    expect(sendsBackToCheck(renamed)).toBe(true);
  });

  it('hides a public sighting while it is checked again', () => {
    const impact = editImpact(
      { status: SubmissionStatus.VERIFIED, is_visible: true },
      original,
      edited({ name: 'Badger' }),
    );

    expect(impact).toBe(EditImpact.RECHECK_AND_HIDE);
    expect(sendsBackToCheck(impact)).toBe(true);
  });

  it('never checks a draft on save', () => {
    expect(
      editImpact(
        { status: SubmissionStatus.DRAFT, is_visible: false },
        original,
        edited({ name: 'Badger' }),
      ),
    ).toBe(EditImpact.DRAFT);
  });

  it('needs a new name or place to check a rejected sighting again', () => {
    const rejected = { status: SubmissionStatus.REJECTED, is_visible: false };

    expect(editImpact(rejected, original, edited({ behavior: '' }))).toBe(
      EditImpact.REJECTED_DETAILS,
    );
    expect(editImpact(rejected, original, edited({ name: 'Badger' }))).toBe(
      EditImpact.RECHECK,
    );
  });
});
