import { describe, expect, it } from 'vitest';
import { animalLink, scientificNameFrom } from './animal-link';

describe('animal link', () => {
  it('is made of the scientific name', () => {
    expect(animalLink(' Strix aluco')).toBe('/discover/animal/strix-aluco');
  });

  it('leads back to the scientific name', () => {
    expect(scientificNameFrom('canis-lupus-familiaris')).toBe(
      'canis lupus familiaris',
    );
  });
});
