import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { SpeciesPictureComponent } from './species-picture.component';

describe('SpeciesPictureComponent', () => {
  it('shows an icon without a photo, and when the photo is broken', async () => {
    const fixture = TestBed.createComponent(SpeciesPictureComponent);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelector('app-icon')).toBeTruthy();

    fixture.componentRef.setInput('url', 'https://images.example/fox.jpg');
    await fixture.whenStable();
    expect(element.querySelector('img')?.src).toBe(
      'https://images.example/fox.jpg',
    );

    element.querySelector('img')?.dispatchEvent(new Event('error'));
    await fixture.whenStable();
    expect(element.querySelector('img')).toBeNull();
    expect(element.querySelector('app-icon')).toBeTruthy();
  });
});
