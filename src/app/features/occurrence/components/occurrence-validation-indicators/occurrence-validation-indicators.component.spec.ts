import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { SubmissionStatus } from '../../../../services/occurrence/occurrence.model';
import { OccurrenceValidationIndicatorsComponent } from './occurrence-validation-indicators.component';

describe('OccurrenceValidationIndicatorsComponent', () => {
  it.each([
    [SubmissionStatus.IN_REVIEW, 0],
    [SubmissionStatus.REJECTED, 0],
    [SubmissionStatus.NAME_VERIFIED, 1],
    [SubmissionStatus.GEO_CONTINENT_VERIFIED, 2],
    [SubmissionStatus.GEO_COUNTRY_VERIFIED, 3],
    [SubmissionStatus.GEO_REGION_VERIFIED, 4],
    [SubmissionStatus.GEO_LOCALITY_VERIFIED, 5],
    [SubmissionStatus.VERIFIED, 5],
  ])('shows %s as %i of 5 checks', (status, completed) => {
    const fixture = TestBed.createComponent(
      OccurrenceValidationIndicatorsComponent,
    );
    fixture.componentRef.setInput('status', status);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelectorAll('.check')).toHaveLength(5);
    expect(element.querySelectorAll('.check--complete')).toHaveLength(
      completed,
    );
    expect(
      element
        .querySelector('[role="progressbar"]')
        ?.getAttribute('aria-valuenow'),
    ).toBe(String(completed));
  });
});
