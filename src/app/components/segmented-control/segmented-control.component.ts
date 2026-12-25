import { Component, input, output } from '@angular/core';

export interface Segment<T extends string> {
  value: T;
  label: string;
}

@Component({
  selector: 'segmented-control',
  templateUrl: './segmented-control.component.html',
  styleUrl: './segmented-control.component.scss',
})
export class SegmentedControlComponent<T extends string> {
  readonly label = input.required<string>();
  readonly segments = input.required<Segment<T>[]>();
  readonly selected = input.required<T>();
  readonly select = output<T>();
}
