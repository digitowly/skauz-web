import { describe, expect, it } from 'vitest';
import { SubmissionStatus } from './occurrence.model';
import { canShare, nextAction, sightingState } from './sighting-state';

describe('sighting state', () => {
  const sighting = (
    status: SubmissionStatus,
    is_visible = false,
    submitted_name = 'Red fox',
  ) => ({ status, is_visible, submitted_name });

  it.each([
    [SubmissionStatus.DRAFT, 'not-checked', 'verify'],
    [SubmissionStatus.IN_REVIEW, 'checking', 'share'],
    [SubmissionStatus.NAME_VERIFIED, 'place-not-checked', 'verify'],
    [SubmissionStatus.GEO_CONTINENT_VERIFIED, 'verified', 'share'],
    [SubmissionStatus.GEO_COUNTRY_VERIFIED, 'verified', 'share'],
    [SubmissionStatus.GEO_REGION_VERIFIED, 'verified', 'share'],
    [SubmissionStatus.GEO_LOCALITY_VERIFIED, 'verified', 'share'],
    [SubmissionStatus.VERIFIED, 'verified', 'share'],
    [SubmissionStatus.REJECTED, 'needs-fix', 'fix'],
    [SubmissionStatus.DELETED, 'unavailable', null],
    [SubmissionStatus.UNKNOWN, 'unavailable', null],
    ['new' as SubmissionStatus, 'unavailable', null],
  ])('reads %s as %s and offers %s', (status, state, action) => {
    expect(sightingState(sighting(status))).toBe(state);
    expect(nextAction(sighting(status))).toBe(action);
    expect(canShare(sighting(status))).toBe(state === 'verified');
  });

  it('asks for a name when there is none', () => {
    const unnamed = sighting(SubmissionStatus.VERIFIED, false, ' ');
    expect(sightingState(unnamed)).toBe('to-name');
    expect(nextAction(unnamed)).toBe('fix');
    expect(canShare(unnamed)).toBe(false);
  });

  it('can take a public sighting back', () => {
    const shared = sighting(SubmissionStatus.VERIFIED, true);
    expect(nextAction(shared)).toBe('make-private');
    expect(canShare(shared)).toBe(false);
  });
});
