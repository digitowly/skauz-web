import { describe, expect, it } from 'vitest';
import {
  SpeciesEcology,
  SpeciesImage,
  SpeciesProfile,
  SpeciesSize,
} from '../../services/species-content/species-content.model';
import {
  animalSections,
  classification,
  factSource,
  heardMost,
  photoCredit,
} from './animal-facts';

const LOCALE = 'en-US';
const nothing = {
  habitats: [],
  activity_times: [],
  migration: null,
  hibernation_or_torpor: null,
  vocal_peak_months: [],
} as unknown as SpeciesEcology;
const unmeasured = {
  length_cm: null,
  wingspan_cm: null,
  mass_g: null,
} as unknown as SpeciesSize;

const sections = (
  ecology: Partial<SpeciesEcology> = {},
  size: Partial<SpeciesSize> = {},
) =>
  animalSections(
    {
      ecology: { ...nothing, ...ecology },
      size: { ...unmeasured, ...size },
    } as SpeciesProfile,
    LOCALE,
  );
const lifeText = (ecology: Partial<SpeciesEcology>) => {
  const life = sections(ecology).find(({ id }) => id === 'life');
  return life && 'text' in life ? life.text : undefined;
};

describe('animal facts', () => {
  it('names class, family and status, and leaves out what is unknown', () => {
    const profile = (cls: string, conservation_status: string | null) =>
      ({
        taxonomy: { class: cls, family: 'Strigidae' },
        conservation_status,
      }) as SpeciesProfile;

    expect(classification(profile('Aves', 'LC'))).toBe(
      'Bird · Strigidae · Least concern',
    );
    expect(classification(profile('Insecta', 'UNKNOWN'))).toBe('Strigidae');
    expect(classification(profile('Mammalia', null))).toBe(
      'Mammal · Strigidae',
    );
  });

  it('has no section without data', () => {
    expect(sections()).toEqual([]);
    expect(sections({ habitats: ['unheard_of'] })).toEqual([]);
  });

  it('puts the sections in order', () => {
    const all = sections(
      {
        vocal_peak_months: [4],
        habitats: ['forest', 'human_modified'],
        migration: 'resident',
      },
      { mass_g: 496 },
    );
    expect(all.map(({ id }) => id)).toEqual([
      'voice',
      'habitat',
      'life',
      'size',
    ]);
    expect(all[1]).toMatchObject({
      text: 'Lives in forests, towns and farmland.',
    });
  });

  it('marks the months of the voice', () => {
    const [voice] = sections({ vocal_peak_months: [1, 12] });
    const months = 'months' in voice ? voice.months : [];
    expect(months.map(({ letter }) => letter).join('')).toBe('JFMAMJJASOND');
    expect(months.filter(({ isPeak }) => isPeak)).toHaveLength(2);
  });

  it.each([
    [[], ''],
    [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], ''],
    [[4], 'Heard most in April.'],
    [[3, 4, 5], 'Heard most from March to May.'],
    [[1, 8, 9, 10, 11, 12], 'Heard most from August to January.'],
    [[2, 3, 10], 'Heard most from February to March and in October.'],
  ])('tells when it is heard: %j', (months, text) => {
    expect(heardMost(months, LOCALE)).toBe(text);
  });

  it.each([
    [
      { activity_times: ['nocturnal'], migration: 'resident' },
      'Active at night. Stays all year.',
    ],
    [
      { activity_times: ['nocturnal', 'crepuscular'] },
      'Active at dusk and dawn and at night.',
    ],
    [
      { activity_times: ['diurnal', 'nocturnal', 'crepuscular'] },
      'Active by day and night.',
    ],
    [
      { migration: 'partial_migrant', hibernation_or_torpor: true },
      'Some migrate, others stay. Hibernates or rests through the cold.',
    ],
    [{ hibernation_or_torpor: false }, undefined],
  ])('describes day and year: %j', (ecology, text) => {
    expect(lifeText(ecology as Partial<SpeciesEcology>)).toBe(text);
  });

  it('writes measures with their units', () => {
    const [size] = sections({}, {
      length_cm: { min: 37, max: 39 },
      wingspan_cm: { min: 99, max: 99 },
      mass_g: 6500,
    } as Partial<SpeciesSize>);
    expect(size).toMatchObject({
      measures: [
        { label: 'Length', value: '37–39 cm' },
        { label: 'Wingspan', value: '99 cm' },
        { label: 'Weight', value: '6.5 kg' },
      ],
    });
  });

  it('credits a photo with what is known', () => {
    const image = (values: Partial<SpeciesImage>) =>
      photoCredit({ origin: 'Wikimedia Commons', ...values } as SpeciesImage);
    expect(image({ photographer: 'Ana', license: 'CC0' })).toBe('Ana, CC0');
    expect(image({ credit_line: 'By Ana' })).toBe('By Ana');
    expect(image({})).toBe('Wikimedia Commons');
  });

  it('shortens a citation and links the paper', () => {
    expect(
      factSource({
        dataset: 'avonet',
        license: 'CC-BY-4.0',
        citation: 'Tobias JA et al. (2022) AVONET. doi:10.1111/ele.13898',
      }),
    ).toEqual({
      name: 'Tobias JA et al. (2022)',
      license: 'CC BY 4.0',
      url: 'https://doi.org/10.1111/ele.13898',
    });
    expect(
      factSource({ dataset: 'avonet', license: 'CC0-1.0', citation: 'AVONET' }),
    ).toEqual({ name: 'avonet', license: 'CC0 1.0', url: null });
  });
});
