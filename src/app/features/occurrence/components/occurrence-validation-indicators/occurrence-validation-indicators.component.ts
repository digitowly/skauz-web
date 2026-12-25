import { Component, computed, input } from '@angular/core';
import { SubmissionStatus } from '../../../../services/occurrence/occurrence.model';

export function completedChecks(status: SubmissionStatus): number {
  switch (status) {
    case SubmissionStatus.NAME_VERIFIED:
      return 1;
    case SubmissionStatus.GEO_CONTINENT_VERIFIED:
      return 2;
    case SubmissionStatus.GEO_COUNTRY_VERIFIED:
      return 3;
    case SubmissionStatus.GEO_REGION_VERIFIED:
      return 4;
    case SubmissionStatus.GEO_LOCALITY_VERIFIED:
    case SubmissionStatus.VERIFIED:
      return 5;
    default:
      return 0;
  }
}

@Component({
  selector: 'occurrence-validation-indicators',
  templateUrl: './occurrence-validation-indicators.component.html',
  styleUrl: './occurrence-validation-indicators.component.scss',
})
export class OccurrenceValidationIndicatorsComponent {
  readonly status = input.required<SubmissionStatus>();

  protected readonly steps = [
    $localize`:@@checkName:Name`,
    $localize`:@@checkContinent:Continent`,
    $localize`:@@checkCountry:Country`,
    $localize`:@@checkRegion:Region`,
    $localize`:@@checkLocality:Locality`,
  ];

  protected readonly completed = computed(() => completedChecks(this.status()));
}
