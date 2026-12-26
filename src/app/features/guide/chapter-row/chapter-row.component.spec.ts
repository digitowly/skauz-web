import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { expect, it } from 'vitest';
import { ChapterRowComponent } from './chapter-row.component';

it('shows a chapter with its number and size', async () => {
  TestBed.configureTestingModule({
    providers: [provideZonelessChangeDetection(), provideRouter([])],
  });
  const fixture = TestBed.createComponent(ChapterRowComponent);
  fixture.componentRef.setInput('group', {
    id: 'bats',
    taxon_group: 'mammals',
    species_count: 51,
  });
  fixture.componentRef.setInput('number', 22);
  await fixture.whenStable();

  const link = fixture.nativeElement.querySelector('a');
  expect(link.getAttribute('href')).toBe('/discover/guide/bats');
  expect(link.querySelector('.number').textContent).toBe('22');
  expect(link.querySelector('.name').textContent).toBe('Bats');
  expect(link.querySelector('.count').textContent).toBe('51');
});
