import { describe, expect, it } from 'vitest';
import {
  Occurrence,
  SubmissionStatus,
} from '../../services/occurrence/occurrence.model';
import {
  formatCoordinates,
  newestFirst,
  observationFacts,
  quantityLabel,
  roughTime,
  sightingState,
} from './sighting';

describe('sighting', () => {
  it.each([
    [SubmissionStatus.DRAFT, 'not-checked'],
    [SubmissionStatus.IN_REVIEW, 'checking'],
    [SubmissionStatus.NAME_VERIFIED, 'checking'],
    [SubmissionStatus.GEO_CONTINENT_VERIFIED, 'verified'],
    [SubmissionStatus.GEO_COUNTRY_VERIFIED, 'verified'],
    [SubmissionStatus.GEO_REGION_VERIFIED, 'verified'],
    [SubmissionStatus.GEO_LOCALITY_VERIFIED, 'verified'],
    [SubmissionStatus.VERIFIED, 'verified'],
    [SubmissionStatus.REJECTED, 'needs-fix'],
    [SubmissionStatus.DELETED, 'unavailable'],
    [SubmissionStatus.UNKNOWN, 'unavailable'],
  ])('reads %s as %s', (status, state) => {
    expect(sightingState(occurrence({ status }))).toBe(state);
  });

  it('asks for a name when there is none', () => {
    expect(sightingState(occurrence({ submitted_name: ' ' }))).toBe('to-name');
  });

  it('lists the facts in order and says what is unknown', () => {
    expect(observationFacts(occurrence())).toEqual([
      { label: 'Noticed', value: 'Saw it', icon: 'eye' },
      { label: 'How many', value: 'One' },
      { label: 'Sex', value: 'Unknown' },
      { label: 'Age', value: 'Unknown' },
      { label: 'How sure', value: 'Certain' },
    ]);
  });

  it('adds what else is known', () => {
    const values = observationFacts(
      occurrence({
        sex: 'female',
        life_stage: 'juvenile',
        behavior: 'Fishing',
        evidence_type: 'carcass',
        is_captive: true,
        confidence: 0.6,
      }),
    ).map(({ value }) => value);
    expect(values).toEqual([
      'Saw it',
      'One',
      'Female',
      'Young',
      'Fishing',
      'Likely',
      'Found dead',
      'Kept animal',
    ]);
  });

  it.each([
    ['auditory', 'none', 'Heard it', 'ear'],
    ['visual', 'track', 'Signs: Tracks', 'paw'],
    ['camera_trap', 'none', 'Camera trap', 'camera'],
    ['acoustic_sensor', 'none', 'Acoustic sensor', 'microphone'],
    ['edna', 'none', 'eDNA', undefined],
    ['something new', 'none', 'Unknown', undefined],
  ])(
    'says how %s with %s was noticed',
    (detection_method, evidence_type, value, icon) => {
      const [noticed] = observationFacts(
        occurrence({ detection_method, evidence_type }),
      );
      expect(noticed.value).toBe(value);
      expect(noticed.icon).toBe(icon);
    },
  );

  it('is not sure below 60 percent', () => {
    expect(
      observationFacts(occurrence({ confidence: 0.59 })).at(-1)?.value,
    ).toBe('Not sure');
  });

  it('leaves out a quantity it does not know', () => {
    expect(quantityLabel(null)).toBe('');
    expect(
      observationFacts(occurrence({ quantity_estimate: null })).map(
        ({ label }) => label,
      ),
    ).not.toContain('How many');
  });

  it.each([
    ['00:00:00', '06:00:00', 'before 6:00'],
    ['06:00:00', '12:00:00', 'morning'],
    ['12:00:00', '18:00:00', 'afternoon'],
    ['18:00:00', '23:59:00', 'evening'],
    ['00:00:00', '23:59:00', 'time not set'],
    ['08:00:00', '08:20:00', undefined],
    [undefined, undefined, undefined],
  ])('reads the window from %s to %s as %s', (time_start, time_end, words) => {
    expect(roughTime({ time_start, time_end })).toBe(words);
  });

  it('writes coordinates with their direction', () => {
    expect(
      formatCoordinates({ latitude: 52.5051, longitude: 13.3786 }, 'en-US'),
    ).toBe('52.5051° N, 13.3786° E');
    expect(
      formatCoordinates({ latitude: -33.9, longitude: -70.6 }, 'en-US'),
    ).toBe('33.9000° S, 70.6000° W');
  });

  it('puts the newest first and leaves the original alone', () => {
    const older = occurrence({
      id: 'older',
      observed_at: '2026-11-04T08:00:00Z',
    });
    const newer = occurrence({
      id: 'newer',
      observed_at: '2026-11-12T08:00:00+01:00',
    });
    const list = [older, newer];
    expect(newestFirst(list).map(({ id }) => id)).toEqual(['newer', 'older']);
    expect(list[0]).toBe(older);
  });
});

function occurrence(changes: Partial<Occurrence> = {}): Occurrence {
  return {
    id: 'id',
    author: { id: 'scout-id', nickname: 'Scout', image: '', role: 'user' },
    submitted_name: 'Red fox',
    description: null,
    confidence: 0.95,
    observed_at: '2026-11-08T21:10:00Z',
    status: SubmissionStatus.VERIFIED,
    is_visible: false,
    kingdom: 'Animalia',
    detection_method: 'visual',
    evidence_type: 'none',
    quantity_estimate: 'single',
    coordinates: { latitude: 52.52, longitude: 13.405 },
    ...changes,
  };
}
