import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SpeciesOverviewModalComponent } from './species-overview-modal.component';
import { inputBinding, signal } from '@angular/core';
import { ModalService } from '../../../services/modal/modal.service';
import { SpeciesProfile } from '../../../services/species-content/species-content.model';

describe('SpeciesOverviewModalComponent', () => {
  let fixture: ComponentFixture<SpeciesOverviewModalComponent>;
  const profile = signal<SpeciesProfile | null>(null);

  const owl: SpeciesProfile = {
    species_id: 492,
    binomial_name: 'Strix aluco',
    description: {
      kind: 'wikipedia_lead',
      language: 'DE',
      paragraphs: ['Der Waldkauz ist eine Eule.'],
      license: 'CC BY-SA 4.0',
      sources: [
        {
          name: 'wikipedia',
          url: 'https://de.wikipedia.org/wiki/Waldkauz',
          timestamp: '2026-12-24T00:00:00Z',
        },
      ],
    },
    header_image: {
      id: 1,
      species_id: 492,
      url: 'https://example.org/owl.jpg',
      description: null,
      origin: 'Wikimedia Commons',
      photographer: 'Jane Doe',
      photographer_url: null,
      source_url: 'https://commons.wikimedia.org/wiki/File:Owl.jpg',
      credit_line: 'Jane Doe, CC BY 3.0, via Wikimedia Commons',
    },
  };

  const modal = () => document.querySelector<HTMLElement>('#test')!;

  async function show(value: SpeciesProfile | null) {
    profile.set(value);
    TestBed.inject(ModalService).open('test');
    await fixture.whenStable();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SpeciesOverviewModalComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(SpeciesOverviewModalComponent, {
      bindings: [
        inputBinding('modalId', signal('test')),
        inputBinding('profile', profile),
      ],
    });
    await fixture.whenStable();
  });

  afterEach(() => fixture.destroy());

  it('shows the description with its source and licence', async () => {
    await show(owl);

    expect(modal().textContent).toContain('Der Waldkauz ist eine Eule.');
    expect(modal().textContent).toContain('CC BY-SA 4.0');
    const source = modal().querySelector('source-link a');
    expect(source?.textContent).toContain('Wikipedia');
    expect(source?.getAttribute('href')).toBe(
      'https://de.wikipedia.org/wiki/Waldkauz',
    );
  });

  it('shows the header photo with its credit line', async () => {
    await show(owl);

    expect(modal().querySelector('.hero-image img')?.getAttribute('src')).toBe(
      'https://example.org/owl.jpg',
    );
    const credit = modal().querySelector('.hero-image-source a');
    expect(credit?.textContent?.trim()).toBe(
      'Jane Doe, CC BY 3.0, via Wikimedia Commons',
    );
    expect(credit?.getAttribute('href')).toBe(
      'https://commons.wikimedia.org/wiki/File:Owl.jpg',
    );
  });

  it('shows the credit line without a link when the photo has no page', async () => {
    await show({
      ...owl,
      header_image: { ...owl.header_image!, source_url: null },
    });

    const credit = modal().querySelector('.hero-image-source');
    expect(credit?.querySelector('a')).toBeNull();
    expect(credit?.textContent).toContain('Jane Doe, CC BY 3.0');
  });

  it('falls back to origin and photographer without a credit line', async () => {
    await show({
      ...owl,
      header_image: { ...owl.header_image!, credit_line: null },
    });

    const credit = modal().querySelector('.hero-image-source');
    expect(credit?.textContent).toContain('Wikimedia Commons');
    expect(credit?.textContent).toContain('Jane Doe');
  });

  it('says so when there is no description', async () => {
    await show(null);

    expect(modal().textContent).toContain('There is no description available');
    expect(modal().querySelector('.hero-image')).toBeNull();
  });
});
