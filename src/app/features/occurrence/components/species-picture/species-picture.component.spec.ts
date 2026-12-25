import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { SpeciesLookupService } from '../../../../services/species-lookup/species-lookup.service';
import { SpeciesPictureComponent } from './species-picture.component';

describe('SpeciesPictureComponent', () => {
  it('shows an icon until the photo is known, and when the photo is broken', async () => {
    const thumbnail = signal<string | null>(null);
    const load = vi.fn().mockResolvedValue(undefined);
    TestBed.configureTestingModule({
      providers: [
        {
          provide: SpeciesLookupService,
          useValue: {
            load,
            species: () => (thumbnail() ? { thumbnail: thumbnail() } : null),
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(SpeciesPictureComponent);
    fixture.componentRef.setInput('species', 'Vulpes vulpes');
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;

    expect(load).toHaveBeenCalledWith('Vulpes vulpes');
    expect(element.querySelector('app-icon')).toBeTruthy();

    thumbnail.set('https://images.example/fox.jpg');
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
