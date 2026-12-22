import { Occurrence, SubmissionStatus } from '../occurrence.model';

export interface OccurrenceEditForm {
  name: string;
  description: string;
  /** Local date, `YYYY-MM-DD`. */
  date: string;
  /** Local time, `HH:mm`. */
  timeStart: string;
  timeEnd: string;
  confidence: number;
  detectionMethod: string;
  evidenceType: string;
  quantity: string;
  sex: string;
  behavior: string;
  coordinates: { latitude: number; longitude: number };
}

/** What saving the changes does to the sighting's checks and visibility. */
export enum EditImpact {
  NO_CHANGES = 'no_changes',
  DETAILS_ONLY = 'details_only',
  DRAFT = 'draft',
  REJECTED_DETAILS = 'rejected_details',
  RECHECK = 'recheck',
  RECHECK_AND_HIDE = 'recheck_and_hide',
}

/** What has to be corrected in the form before it can be saved. */
export enum EditIssue {
  WHEN_MISSING = 'when_missing',
  TIMES_REVERSED = 'times_reversed',
}

export function editFormFrom(occurrence: Occurrence): OccurrenceEditForm {
  const observed = new Date(occurrence.observed_at);
  const timeStart = `${pad(observed.getHours())}:${pad(observed.getMinutes())}`;
  return {
    name: occurrence.submitted_name,
    description: occurrence.description ?? '',
    date: `${observed.getFullYear()}-${pad(observed.getMonth() + 1)}-${pad(observed.getDate())}`,
    timeStart,
    timeEnd: wireTime(occurrence.time_end) ?? timeStart,
    confidence: occurrence.confidence ?? 0.5,
    detectionMethod: occurrence.detection_method || 'visual',
    evidenceType: occurrence.evidence_type || 'none',
    quantity: occurrence.quantity_estimate || 'single',
    sex: occurrence.sex || 'unknown',
    behavior: occurrence.behavior ?? '',
    coordinates: { ...occurrence.coordinates },
  };
}

/** The PATCH body: only the fields that differ from the saved sighting. */
export function editChanges(
  original: OccurrenceEditForm,
  form: OccurrenceEditForm,
): Record<string, unknown> {
  const changes: Record<string, unknown> = {};
  if (nameChanged(original, form)) changes['name'] = form.name.trim();
  if (form.description.trim() !== original.description.trim()) {
    changes['description'] = form.description.trim() || null;
  }
  if (form.confidence !== original.confidence) {
    changes['confidence'] = form.confidence;
  }
  if (form.detectionMethod !== original.detectionMethod) {
    changes['detection_method'] = form.detectionMethod;
  }
  if (sentEvidence(form) !== sentEvidence(original)) {
    changes['evidence_type'] = sentEvidence(form);
  }
  if (sentSex(form) !== sentSex(original)) changes['sex'] = sentSex(form);
  if (form.quantity !== original.quantity) {
    changes['quantity_estimate'] = form.quantity;
  }
  if (form.behavior.trim() !== original.behavior.trim()) {
    changes['behavior'] = form.behavior.trim() || null;
  }
  if (form.date !== original.date || form.timeStart !== original.timeStart) {
    const observedAt = new Date(`${form.date}T${form.timeStart}:00`);
    // A cleared date or time input is empty, which is no valid date.
    if (!Number.isNaN(observedAt.getTime())) {
      changes['observed_at'] = observedAt.toISOString();
    }
  }
  if (form.timeStart !== original.timeStart) {
    changes['time_start'] = `${form.timeStart}:00`;
  }
  if (form.timeEnd !== original.timeEnd) {
    changes['time_end'] = `${form.timeEnd}:00`;
  }
  if (placeChanged(original, form)) {
    changes['coordinates'] = { ...form.coordinates };
  }
  return changes;
}

/** Times that were not touched are left alone, since the backend doesn't check them either. */
export function editIssue(
  original: OccurrenceEditForm,
  form: OccurrenceEditForm,
): EditIssue | undefined {
  if (!form.date || !form.timeStart || !form.timeEnd) {
    return EditIssue.WHEN_MISSING;
  }
  const timesChanged =
    form.timeStart !== original.timeStart || form.timeEnd !== original.timeEnd;
  return timesChanged && form.timeStart > form.timeEnd
    ? EditIssue.TIMES_REVERSED
    : undefined;
}

/** The backend checks a sighting again only when its name or place changes, and never a draft. */
export function editImpact(
  occurrence: Pick<Occurrence, 'status' | 'is_visible'>,
  original: OccurrenceEditForm,
  form: OccurrenceEditForm,
): EditImpact {
  if (Object.keys(editChanges(original, form)).length === 0) {
    return EditImpact.NO_CHANGES;
  }
  if (occurrence.status === SubmissionStatus.DRAFT) return EditImpact.DRAFT;
  if (nameChanged(original, form) || placeChanged(original, form)) {
    return occurrence.is_visible
      ? EditImpact.RECHECK_AND_HIDE
      : EditImpact.RECHECK;
  }
  if (occurrence.status === SubmissionStatus.REJECTED) {
    return EditImpact.REJECTED_DETAILS;
  }
  return EditImpact.DETAILS_ONLY;
}

export function sendsBackToCheck(impact: EditImpact): boolean {
  return (
    impact === EditImpact.RECHECK || impact === EditImpact.RECHECK_AND_HIDE
  );
}

function nameChanged(a: OccurrenceEditForm, b: OccurrenceEditForm): boolean {
  return a.name.trim() !== b.name.trim();
}

function placeChanged(a: OccurrenceEditForm, b: OccurrenceEditForm): boolean {
  return (
    a.coordinates.latitude !== b.coordinates.latitude ||
    a.coordinates.longitude !== b.coordinates.longitude
  );
}

function sentEvidence(form: OccurrenceEditForm): string {
  return form.detectionMethod === 'visual' ? form.evidenceType : 'none';
}

function sentSex(form: OccurrenceEditForm): string {
  return form.quantity === 'single' ? form.sex : 'unknown';
}

function wireTime(value: string | undefined): string | undefined {
  return value && /^\d{2}:\d{2}/.test(value) ? value.slice(0, 5) : undefined;
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}
