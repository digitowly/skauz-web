import { Occurrence, SubmissionStatus } from './occurrence.model';

export type SightingState =
  | 'verified'
  | 'checking'
  | 'place-not-checked'
  | 'needs-fix'
  | 'not-checked'
  | 'to-name'
  | 'unavailable';

export type SightingAction = 'verify' | 'fix' | 'share' | 'make-private';

type Named = Pick<Occurrence, 'status' | 'submitted_name'>;
type Shareable = Named & Pick<Occurrence, 'is_visible'>;

/** A sighting counts as verified as soon as it can be shared, even when the check couldn't confirm every step of the place. */
export function sightingState(occurrence: Named): SightingState {
  if (!occurrence.submitted_name?.trim()) return 'to-name';
  switch (occurrence.status) {
    case SubmissionStatus.DRAFT:
      return 'not-checked';
    case SubmissionStatus.IN_REVIEW:
      return 'checking';
    // The check is over: it found the animal, but no source could say anything about the place.
    case SubmissionStatus.NAME_VERIFIED:
      return 'place-not-checked';
    case SubmissionStatus.REJECTED:
      return 'needs-fix';
    case SubmissionStatus.GEO_CONTINENT_VERIFIED:
    case SubmissionStatus.GEO_COUNTRY_VERIFIED:
    case SubmissionStatus.GEO_REGION_VERIFIED:
    case SubmissionStatus.GEO_LOCALITY_VERIFIED:
    case SubmissionStatus.VERIFIED:
      return 'verified';
    default:
      return 'unavailable';
  }
}

/** What the observer can do next, apart from editing. */
export function nextAction(occurrence: Shareable): SightingAction | null {
  if (occurrence.is_visible) return 'make-private';
  switch (sightingState(occurrence)) {
    case 'not-checked':
    case 'place-not-checked':
      return 'verify';
    case 'needs-fix':
    case 'to-name':
      return 'fix';
    case 'checking':
    case 'verified':
      return 'share';
    default:
      return null;
  }
}

/** Sharing is already offered while the check runs, but only works once it's done. */
export function canShare(occurrence: Shareable): boolean {
  return !occurrence.is_visible && sightingState(occurrence) === 'verified';
}
