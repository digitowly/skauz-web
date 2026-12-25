import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { SegmentedControlComponent } from './segmented-control.component';

describe('SegmentedControlComponent', () => {
  function create() {
    const fixture = TestBed.createComponent(SegmentedControlComponent);
    fixture.componentRef.setInput('label', 'Size');
    fixture.componentRef.setInput('segments', [
      { value: 'small', label: 'Small' },
      { value: 'large', label: 'Large' },
    ]);
    fixture.componentRef.setInput('selected', 'large');
    fixture.detectChanges();
    const buttons = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    );
    return { fixture, buttons };
  }

  it('marks the selected segment', () => {
    const { buttons } = create();

    expect(
      buttons.map((button) => [
        button.textContent!.trim(),
        button.getAttribute('aria-pressed'),
      ]),
    ).toEqual([
      ['Small', 'false'],
      ['Large', 'true'],
    ]);
  });

  it('reports the segment that was pressed', () => {
    const { fixture, buttons } = create();
    const onSelect = vi.fn();
    fixture.componentInstance.select.subscribe(onSelect);

    buttons[0].click();

    expect(onSelect).toHaveBeenCalledExactlyOnceWith('small');
  });
});
