import { formatDate, formatNumber } from '@angular/common';
import {
  DatasetCredit,
  MeasuredRange,
  SpeciesEcology,
  SpeciesImage,
  SpeciesProfile,
  SpeciesSize,
} from '../../services/species-content/species-content.model';

export type AnimalSection =
  | { id: 'voice'; title: string; text: string; months: MonthMark[] }
  | { id: 'habitat' | 'life'; title: string; text: string }
  | { id: 'size'; title: string; measures: Measure[] };

export interface MonthMark {
  letter: string;
  isPeak: boolean;
}

export interface Measure {
  label: string;
  value: string;
}

export interface FactSource {
  name: string;
  license: string;
  url: string | null;
}

const CLASSES: Record<string, string> = {
  Aves: $localize`:@@animalBird:Bird`,
  Mammalia: $localize`:@@animalMammal:Mammal`,
};

const STATUSES: Record<string, string> = {
  LC: $localize`:@@statusLeastConcern:Least concern`,
  NT: $localize`:@@statusNearThreatened:Near threatened`,
  VU: $localize`:@@statusVulnerable:Vulnerable`,
  EN: $localize`:@@statusEndangered:Endangered`,
  CR: $localize`:@@statusCriticallyEndangered:Critically endangered`,
  EW: $localize`:@@statusExtinctInTheWild:Extinct in the wild`,
  EX: $localize`:@@statusExtinct:Extinct`,
};

const HABITATS: Record<string, string> = {
  forest: $localize`:@@habitatForest:forests`,
  woodland: $localize`:@@habitatWoodland:open woodland`,
  shrubland: $localize`:@@habitatShrubland:shrubland`,
  grassland: $localize`:@@habitatGrassland:grassland`,
  mountain_meadow: $localize`:@@habitatMountainMeadow:mountain meadows`,
  savanna: $localize`:@@habitatSavanna:savanna`,
  tundra: $localize`:@@habitatTundra:tundra`,
  desert: $localize`:@@habitatDesert:deserts`,
  rocky: $localize`:@@habitatRocky:rocky places`,
  wetland: $localize`:@@habitatWetland:wetlands`,
  freshwater: $localize`:@@habitatFreshwater:lakes and rivers`,
  coastal: $localize`:@@habitatCoastal:coastal areas`,
  marine: $localize`:@@habitatMarine:the open sea`,
  human_modified: $localize`:@@habitatHumanModified:towns and farmland`,
};

const ACTIVITIES: Record<string, string> = {
  diurnal: $localize`:@@activeByDay:by day`,
  crepuscular: $localize`:@@activeAtDusk:at dusk and dawn`,
  nocturnal: $localize`:@@activeAtNight:at night`,
};

const MIGRATIONS: Record<string, string> = {
  resident: $localize`:@@staysAllYear:Stays all year.`,
  partial_migrant: $localize`:@@someMigrate:Some migrate, others stay.`,
  migrant: $localize`:@@migrates:Migrates.`,
};

/** Class, family and conservation status, as far as they are known. */
export function classification(profile: SpeciesProfile): string {
  return [
    CLASSES[profile.taxonomy.class],
    profile.taxonomy.family,
    STATUSES[profile.conservation_status ?? ''],
  ]
    .filter(Boolean)
    .join(' · ');
}

/** Only what there is something to say about, so an animal can have no section at all. */
export function animalSections(
  { ecology, size }: Pick<SpeciesProfile, 'ecology' | 'size'>,
  locale: string,
): AnimalSection[] {
  const sections: AnimalSection[] = [];

  const heard = heardMost(ecology.vocal_peak_months, locale);
  if (heard) {
    sections.push({
      id: 'voice',
      title: $localize`:@@sectionVoice:Voice`,
      text: heard,
      months: Array.from({ length: 12 }, (_, index) => ({
        letter: monthName(index + 1, locale, 'LLLLL'),
        isPeak: ecology.vocal_peak_months.includes(index + 1),
      })),
    });
  }

  const habitats = words(ecology.habitats, HABITATS).join(', ');
  if (habitats) {
    sections.push({
      id: 'habitat',
      title: $localize`:@@sectionHabitat:Habitat`,
      text: $localize`:@@livesIn:Lives in ${habitats}:habitats:.`,
    });
  }

  const life = dayAndYear(ecology);
  if (life) {
    sections.push({
      id: 'life',
      title: $localize`:@@sectionLife:Day and year`,
      text: life,
    });
  }

  const measures = animalMeasures(size, locale);
  if (measures.length) {
    sections.push({
      id: 'size',
      title: $localize`:@@sectionSize:Size`,
      measures,
    });
  }
  return sections;
}

/** "Heard most from August to January." The year is a circle, so a stretch can go past its end. */
export function heardMost(months: number[], locale: string): string {
  const isPeak = (month: number) => months.includes(((month + 11) % 12) + 1);
  const all = Array.from({ length: 12 }, (_, index) => index + 1);
  if (!months.length || all.every(isPeak)) return '';

  const stretches = all
    .filter((month) => isPeak(month) && !isPeak(month - 1))
    .map((first) => {
      let last = first;
      while (isPeak(last + 1)) last++;
      const from = monthName(first, locale, 'LLLL');
      if (last === first) return $localize`:@@inMonth:in ${from}:month:`;
      const to = monthName(((last + 11) % 12) + 1, locale, 'LLLL');
      return $localize`:@@fromMonthToMonth:from ${from}:first: to ${to}:last:`;
    });
  return $localize`:@@heardMost:Heard most ${listed(stretches)}:months:.`;
}

function dayAndYear(ecology: SpeciesEcology): string {
  const times = words(
    ['diurnal', 'crepuscular', 'nocturnal'].filter((time) =>
      ecology.activity_times.includes(time),
    ),
    ACTIVITIES,
  );
  return [
    times.length === 3
      ? $localize`:@@activeDayAndNight:Active by day and night.`
      : times.length
        ? $localize`:@@activeWhen:Active ${listed(times)}:times:.`
        : '',
    MIGRATIONS[ecology.migration ?? ''],
    ecology.hibernation_or_torpor
      ? $localize`:@@hibernates:Hibernates or rests through the cold.`
      : '',
  ]
    .filter(Boolean)
    .join(' ');
}

function animalMeasures(size: SpeciesSize, locale: string): Measure[] {
  const centimetres = ({ min, max }: MeasuredRange) => {
    const [from, to] = [number(min, locale), number(max, locale)];
    return `${from === to ? from : `${from}–${to}`} cm`;
  };
  return [
    size.length_cm && {
      label: $localize`:@@measureLength:Length`,
      value: centimetres(size.length_cm),
    },
    size.wingspan_cm && {
      label: $localize`:@@measureWingspan:Wingspan`,
      value: centimetres(size.wingspan_cm),
    },
    size.mass_g && {
      label: $localize`:@@measureWeight:Weight`,
      value:
        size.mass_g >= 1000
          ? `${number(size.mass_g / 1000, locale)} kg`
          : `${number(size.mass_g, locale)} g`,
    },
  ].filter((measure) => !!measure);
}

export function photoCredit(image: SpeciesImage): string {
  const credit = [image.photographer, image.license].filter(Boolean).join(', ');
  return credit || image.credit_line || image.origin;
}

/** "Tobias JA et al. (2022)" out of the whole citation, linked to the paper. */
export function factSource(credit: DatasetCredit): FactSource {
  const doi = credit.citation.match(/doi:(\S+)/)?.[1];
  return {
    name: credit.citation.match(/^.*?\(\d{4}\)/)?.[0] ?? credit.dataset,
    license: credit.license.replace(/^(CC\d?)-/, '$1 ').replace(/-(\d)/, ' $1'),
    url: doi ? `https://doi.org/${doi}` : null,
  };
}

function words(codes: string[], names: Record<string, string>): string[] {
  return codes.map((code) => names[code]).filter(Boolean);
}

function listed(parts: string[]): string {
  if (parts.length < 2) return parts.join('');
  const last = parts[parts.length - 1];
  return $localize`:@@listAnd:${parts.slice(0, -1).join(', ')}:items: and ${last}:last:`;
}

function monthName(month: number, locale: string, format: string): string {
  return formatDate(new Date(2026, month - 1, 1), format, locale);
}

function number(value: number, locale: string): string {
  return formatNumber(value, locale, value >= 100 ? '1.0-0' : '1.0-1');
}
