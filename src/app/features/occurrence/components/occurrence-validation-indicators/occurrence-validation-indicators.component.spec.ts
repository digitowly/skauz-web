import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { SubmissionStatus } from '../../../../services/occurrence/occurrence.model';
import { OccurrenceValidationIndicatorsComponent } from './occurrence-validation-indicators.component';

describe('OccurrenceValidationIndicatorsComponent', () => {
  let fixture: ComponentFixture<OccurrenceValidationIndicatorsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OccurrenceValidationIndicatorsComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(OccurrenceValidationIndicatorsComponent);
    fixture.componentRef.setInput('status', SubmissionStatus.IN_REVIEW);
    fixture.detectChanges();
  });

  it.each([
    [SubmissionStatus.IN_REVIEW, 0],
    [SubmissionStatus.NAME_VERIFIED, 1],
    [SubmissionStatus.GEO_CONTINENT_VERIFIED, 2],
    [SubmissionStatus.GEO_COUNTRY_VERIFIED, 2],
    [SubmissionStatus.GEO_REGION_VERIFIED, 3],
    [SubmissionStatus.GEO_LOCALITY_VERIFIED, 4],
    [SubmissionStatus.VERIFIED, 4],
  ])('renders %s with %i completed steps', (status, completedSteps) => {
    fixture.componentRef.setInput('status', status);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelectorAll('.validation-step--complete'),
    ).toHaveLength(completedSteps);
    expect(
      fixture.nativeElement
        .querySelector('.verification-progress')
        .getAttribute('aria-valuenow'),
    ).toBe(String(completedSteps));
  });

  it('renders checks for complete steps and empty rings for the rest', () => {
    fixture.componentRef.setInput(
      'status',
      SubmissionStatus.GEO_CONTINENT_VERIFIED,
    );
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelectorAll(
        '.validation-step--complete app-icon[name="check"]',
      ),
    ).toHaveLength(2);
    expect(
      fixture.nativeElement.querySelectorAll('.validation-step-dot--not-checked'),
    ).toHaveLength(2);
    expect(
      fixture.nativeElement.querySelectorAll('app-icon[name="cross"]'),
    ).toHaveLength(0);
  });

  it('crosses only the failed check and leaves the skipped ones unchecked', () => {
    fixture.componentRef.setInput('status', SubmissionStatus.REJECTED);
    fixture.componentRef.setInput('failed', true);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelectorAll(
        '.validation-step--failed app-icon[name="cross"]',
      ),
    ).toHaveLength(1);
    expect(
      fixture.nativeElement.querySelectorAll('.validation-step-dot--not-checked'),
    ).toHaveLength(3);
  });

  it('marks the first unfinished check of a rejected sighting as failed', () => {
    fixture.componentRef.setInput('status', SubmissionStatus.NAME_VERIFIED);
    fixture.componentRef.setInput('failed', true);
    fixture.detectChanges();

    const steps = fixture.nativeElement.querySelectorAll('.validation-step');
    expect(steps[1].classList).toContain('validation-step--failed');
    expect(
      fixture.nativeElement.querySelectorAll('.validation-step--failed'),
    ).toHaveLength(1);
  });

  it('marks no check as failed by default', () => {
    fixture.componentRef.setInput('status', SubmissionStatus.NAME_VERIFIED);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelectorAll('.validation-step--failed'),
    ).toHaveLength(0);
  });
});
