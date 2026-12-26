import { Component } from '@angular/core';

const ROWS = 14;
/** Enough for the widest page; a phone shows the middle ones. */
const COLUMNS = 81;

/** Rows of dots that grow until only paper is left. */
const DOTS = Array.from({ length: ROWS * COLUMNS }, (_, index) => {
  const row = Math.floor(index / COLUMNS);
  const x = (index % COLUMNS) * 10 + (row % 2 ? 5 : 0);
  const y = row * 8.7 + 4;
  const r = 0.5 + row * 0.62;
  return `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
})
  .join('')
  .replace(/\d+\.\d{3,}/g, (value) => Number(value).toFixed(2));

/** Lets a photo dissolve into the paper below it. */
@Component({
  selector: 'print-dots',
  template: `
    <svg viewBox="0 0 800 132" preserveAspectRatio="xMidYMax slice">
      <path [attr.d]="dots" />
      <rect y="118" width="800" height="16" />
    </svg>
  `,
  styles: `
    :host {
      position: absolute;
      right: 0;
      bottom: -1px;
      left: 0;
      height: 132px;
      color: var(--color-page);
      pointer-events: none;
    }

    svg {
      display: block;
      width: 100%;
      height: 100%;
      fill: currentColor;
    }
  `,
  host: { 'aria-hidden': 'true' },
})
export class PrintDotsComponent {
  protected readonly dots = DOTS;
}
