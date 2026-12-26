import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { SightingState } from '../../../../services/occurrence/sighting-state';
import { SightingTagComponent } from './sighting-tag.component';

describe('SightingTagComponent', () => {
  it.each<[SightingState, string, boolean]>([
    ['verified', 'Verified', true],
    ['checking', 'Checking', true],
    ['place-not-checked', 'Place not checked', false],
    ['needs-fix', 'Needs a fix', true],
    ['not-checked', 'Not checked', false],
    ['to-name', 'To name', false],
    ['unavailable', 'Unavailable', false],
  ])('shows %s as "%s"', (state, label, hasIcon) => {
    const fixture = TestBed.createComponent(SightingTagComponent);
    fixture.componentRef.setInput('state', state);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent.trim()).toBe(label);
    expect(!!fixture.nativeElement.querySelector('app-icon')).toBe(hasIcon);
    expect(fixture.nativeElement.getAttribute('data-state')).toBe(state);
  });
});
