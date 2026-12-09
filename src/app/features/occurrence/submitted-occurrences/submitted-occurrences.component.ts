import { Component, computed, effect, inject } from '@angular/core';
import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { UserOccurrencesService } from '../../../services/occurrence/user-occurrences/user-occurrences.service';
import {
  Occurrence,
  SubmissionStatus,
} from '../../../services/occurrence/occurrence.model';
import { IconComponent } from '../../../components/icon/icon.component';
import { OccurrenceValidationService } from '../../../services/occurrence/occurrence-validation/occurrence-validation.service';

@Component({
  selector: 'submitted-occurrences',
  imports: [
    IconComponent,
    DatePipe,
    RouterLink,
    NgTemplateOutlet,
  ],
  templateUrl: './submitted-occurrences.component.html',
  styleUrl: './submitted-occurrences.component.scss',
})
export class SubmittedOccurrencesComponent {
  private readonly userOccurrencesService = inject(UserOccurrencesService);
  private validationReloadPending = false;
  private readonly validationService = inject(OccurrenceValidationService);

  protected readonly hasLoadedOccurrences = computed(
    () => this.userOccurrencesService.resource.status() === 'resolved',
  );

  protected readonly hasLoadError = computed(
    () => this.userOccurrencesService.resource.status() === 'error',
  );

  protected readonly isLoading = computed(() => {
    const status = this.userOccurrencesService.resource.status();
    return status === 'loading' || status === 'reloading';
  });

  protected readonly occurrences = computed<Occurrence[]>(() => {
    if (this.hasLoadError()) return [];
    const occurrences = this.userOccurrencesService.resource.value() || [];
    if (this.validationService.resource.status() !== 'resolved') {
      return occurrences;
    }

    const result = this.validationService.resource.value();
    if (!result) return occurrences;

    return occurrences.map((occurrence) =>
      occurrence.id === result.id
        ? { ...occurrence, status: result.status }
        : occurrence,
    );
  });

  /** What needs the observer comes first: rejected sightings and ones never sent for checking. */
  protected readonly groups = computed(() => {
    const needsYou: Occurrence[] = [];
    const others: Occurrence[] = [];
    for (const occurrence of this.occurrences()) {
      (needsObserver(occurrence) ? needsYou : others).push(occurrence);
    }
    return { needsYou, others };
  });

  protected readonly statusPill = statusPill;

  constructor() {
    effect(() => {
      const validationStatus = this.validationService.resource.status();
      const occurrencesStatus = this.userOccurrencesService.resource.status();

      if (validationStatus !== 'resolved') {
        this.validationReloadPending = false;
        return;
      }

      if (!this.validationReloadPending) {
        this.validationReloadPending =
          this.userOccurrencesService.resource.reload();
        return;
      }

      if (occurrencesStatus === 'resolved') {
        this.validationService.resource.set(undefined);
        this.validationReloadPending = false;
      }
    });
  }

  protected reloadOccurrences(): void {
    this.userOccurrencesService.resource.reload();
  }
}

type PillTone = 'public' | 'private' | 'danger' | 'warning' | 'info' | 'quiet';

function needsObserver(occurrence: Occurrence): boolean {
  return (
    occurrence.status === SubmissionStatus.REJECTED ||
    occurrence.status === SubmissionStatus.DRAFT
  );
}

function statusPill(occurrence: Occurrence): { tone: PillTone; label: string } {
  switch (occurrence.status) {
    case SubmissionStatus.DRAFT:
      return { tone: 'warning', label: $localize`:@@sightingsStatusNotChecked:Not checked` };
    case SubmissionStatus.IN_REVIEW:
    case SubmissionStatus.NAME_VERIFIED:
      return { tone: 'info', label: $localize`:@@sightingsStatusChecking:Checking` };
    case SubmissionStatus.REJECTED:
      return { tone: 'danger', label: $localize`:@@sightingsStatusNeedsFix:Needs a fix` };
    case SubmissionStatus.DELETED:
    case SubmissionStatus.UNKNOWN:
      return { tone: 'quiet', label: $localize`:@@sightingsStatusUnavailable:Unavailable` };
    default:
      return occurrence.is_visible
        ? { tone: 'public', label: $localize`:@@sightingsStatusPublic:Public` }
        : { tone: 'private', label: $localize`:@@sightingsStatusPrivate:Private` };
  }
}
