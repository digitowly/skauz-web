import { Component, computed, input } from '@angular/core';
import { IconComponent } from '../../../../components/icon/icon.component';
import { SubmissionStatus } from '../../../../services/occurrence/occurrence.model';

export function completedChecks(status: SubmissionStatus): number {
  switch (status) {
    case SubmissionStatus.NAME_VERIFIED:
      return 1;
    case SubmissionStatus.GEO_CONTINENT_VERIFIED:
    case SubmissionStatus.GEO_COUNTRY_VERIFIED:
      return 2;
    case SubmissionStatus.GEO_REGION_VERIFIED:
      return 3;
    case SubmissionStatus.GEO_LOCALITY_VERIFIED:
    case SubmissionStatus.VERIFIED:
      return 4;
    default:
      return 0;
  }
}

@Component({
  selector: 'occurrence-validation-indicators',
  imports: [IconComponent],
  templateUrl: './occurrence-validation-indicators.component.html',
  styleUrl: './occurrence-validation-indicators.component.scss',
})
export class OccurrenceValidationIndicatorsComponent {
  readonly status = input.required<SubmissionStatus>();

  protected readonly validationSteps = [
    'name',
    'continent',
    'area',
    'locality',
  ] as const;

  /** Marks the first unfinished check as the one that failed. */
  readonly failed = input(false);

  protected readonly completedSteps = computed(() =>
    completedChecks(this.status()),
  );

  protected isStepFailed(stepIndex: number): boolean {
    return this.failed() && stepIndex === this.completedSteps();
  }

  protected isStepComplete(stepIndex: number): boolean {
    return stepIndex < this.completedSteps();
  }
}
