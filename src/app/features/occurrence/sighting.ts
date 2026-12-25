import { formatNumber } from '@angular/common';
import { Coordinate } from '../../model/coordinate';
import { IconName } from '../../services/icon-registry/icon-registry.model';
import {
  Occurrence,
  SubmissionStatus,
} from '../../services/occurrence/occurrence.model';

export type SightingState =
  | 'verified'
  | 'checking'
  | 'needs-fix'
  | 'not-checked'
  | 'to-name'
  | 'unavailable';

export interface SightingFact {
  label: string;
  value: string;
  icon?: IconName;
}

/** A sighting counts as verified as soon as it can be shared, even when the check couldn't confirm every step of the place. */
export function sightingState(
  occurrence: Pick<Occurrence, 'status' | 'submitted_name'>,
): SightingState {
  if (!occurrence.submitted_name?.trim()) return 'to-name';
  switch (occurrence.status) {
    case SubmissionStatus.DRAFT:
      return 'not-checked';
    case SubmissionStatus.IN_REVIEW:
    case SubmissionStatus.NAME_VERIFIED:
      return 'checking';
    case SubmissionStatus.REJECTED:
      return 'needs-fix';
    case SubmissionStatus.DELETED:
    case SubmissionStatus.UNKNOWN:
      return 'unavailable';
    default:
      return 'verified';
  }
}

const QUANTITIES: Record<string, string> = {
  single: $localize`:@@factOne:One`,
  pair: $localize`:@@factPair:A pair`,
  small_group: $localize`:@@factSmallGroup:3 to 10`,
  large_group: $localize`:@@factLargeGroup:A big group`,
  herd: $localize`:@@factHerd:A herd`,
  flock: $localize`:@@factFlock:A flock`,
};

const SIGNS: Record<string, string> = {
  track: $localize`:@@factTracks:Tracks`,
  scat: $localize`:@@factDroppings:Droppings`,
  nest: $localize`:@@factNest:Nest`,
  pellet: $localize`:@@factPellet:Pellet`,
  feather: $localize`:@@factFeathers:Feathers`,
  food_remains: $localize`:@@factFoodRemains:Food remains`,
  burrow: $localize`:@@factBurrow:Burrow`,
};

const DETECTIONS: Record<string, { value: string; icon?: IconName }> = {
  visual: { value: $localize`:@@factSawIt:Saw it`, icon: 'eye' },
  auditory: { value: $localize`:@@factHeardIt:Heard it`, icon: 'ear' },
  camera_trap: {
    value: $localize`:@@sightingOptionCameraTrap:Camera trap`,
    icon: 'camera',
  },
  acoustic_sensor: {
    value: $localize`:@@sightingOptionAcousticSensor:Acoustic sensor`,
    icon: 'microphone',
  },
  edna: { value: $localize`:@@sightingOptionEdna:eDNA` },
};

const UNKNOWN = $localize`:@@factUnknown:Unknown`;

const SEXES: Record<string, string> = {
  male: $localize`:@@factMale:Male`,
  female: $localize`:@@factFemale:Female`,
};

const AGES: Record<string, string> = {
  adult: $localize`:@@factAdult:Adult`,
  subadult: $localize`:@@factSubadult:Nearly adult`,
  juvenile: $localize`:@@factYoung:Young`,
  egg: $localize`:@@factEgg:Egg`,
};

export function quantityLabel(quantity?: string | null): string {
  return QUANTITIES[quantity ?? ''] ?? '';
}

export function observationFacts(occurrence: Occurrence): SightingFact[] {
  const facts: SightingFact[] = [
    { label: $localize`:@@factNoticed:Noticed`, ...noticed(occurrence) },
  ];
  const add = (label: string, value?: string | null) => {
    if (value?.trim()) facts.push({ label, value });
  };
  add(
    $localize`:@@factHowMany:How many`,
    quantityLabel(occurrence.quantity_estimate),
  );
  add($localize`:@@factSex:Sex`, SEXES[occurrence.sex ?? ''] ?? UNKNOWN);
  add($localize`:@@factAge:Age`, AGES[occurrence.life_stage ?? ''] ?? UNKNOWN);
  add($localize`:@@factDoing:Doing`, occurrence.behavior);
  add($localize`:@@factHowSure:How sure`, certainty(occurrence.confidence));
  if (occurrence.evidence_type === 'carcass') {
    add(
      $localize`:@@factCondition:Condition`,
      $localize`:@@factFoundDead:Found dead`,
    );
  }
  if (occurrence.is_captive) {
    add($localize`:@@factWild:Wild?`, $localize`:@@factKept:Kept animal`);
  }
  return facts;
}

function noticed(occurrence: Occurrence): Omit<SightingFact, 'label'> {
  const sign = SIGNS[occurrence.evidence_type];
  if (sign) {
    return { value: $localize`:@@factSigns:Signs: ${sign}:sign:`, icon: 'paw' };
  }
  return DETECTIONS[occurrence.detection_method] ?? { value: UNKNOWN };
}

function certainty(confidence: number): string {
  if (confidence >= 0.9) return $localize`:@@factCertain:Certain`;
  if (confidence >= 0.6) return $localize`:@@factLikely:Likely`;
  return $localize`:@@factNotSure:Not sure`;
}

/** Rough times are stored as fixed windows. Nobody said "from 12:00 to 18:00", so they read as words. */
const ROUGH_TIMES: Record<string, string> = {
  '00:00-06:00': $localize`:@@timeBeforeSix:before 6:00`,
  '06:00-12:00': $localize`:@@timeMorning:morning`,
  '12:00-18:00': $localize`:@@timeAfternoon:afternoon`,
  '18:00-23:59': $localize`:@@timeEvening:evening`,
  '00:00-23:59': $localize`:@@timeNotSet:time not set`,
};

export function roughTime(
  occurrence: Pick<Occurrence, 'time_start' | 'time_end'>,
): string | undefined {
  const { time_start, time_end } = occurrence;
  return ROUGH_TIMES[`${time_start?.slice(0, 5)}-${time_end?.slice(0, 5)}`];
}

export function newestFirst(occurrences: Occurrence[]): Occurrence[] {
  return [...occurrences].sort(
    (a, b) => Date.parse(b.observed_at) - Date.parse(a.observed_at),
  );
}

export function formatCoordinates(
  { latitude, longitude }: Coordinate,
  locale: string,
): string {
  const degrees = (value: number) =>
    `${formatNumber(Math.abs(value), locale, '1.4-4')}°`;
  const northOrSouth =
    latitude < 0 ? $localize`:@@compassSouth:S` : $localize`:@@compassNorth:N`;
  const eastOrWest =
    longitude < 0 ? $localize`:@@compassWest:W` : $localize`:@@compassEast:E`;
  return `${degrees(latitude)} ${northOrSouth}, ${degrees(longitude)} ${eastOrWest}`;
}
