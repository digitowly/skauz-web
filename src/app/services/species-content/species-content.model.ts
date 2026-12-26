export interface DescriptionSource {
  name: string;
  url: string;
  timestamp: string;
}

export interface SpeciesDescription {
  kind: 'summary' | 'wikipedia_lead';
  language: string;
  paragraphs: string[];
  license: string | null;
  sources: DescriptionSource[];
}

export interface SpeciesImage {
  id: number;
  species_id: number;
  url: string;
  description: string | null;
  origin: string;
  photographer: string | null;
  photographer_url: string | null;
  license: string | null;
  license_url: string | null;
  source_url: string | null;
  credit_line: string | null;
}

export interface MeasuredRange {
  min: number;
  max: number;
}

export interface SpeciesSize {
  length_cm: MeasuredRange | null;
  wingspan_cm: MeasuredRange | null;
  mass_g: number | null;
}

export interface SpeciesEcology {
  habitats: string[];
  migration: string | null;
  activity_times: string[];
  hibernation_or_torpor: boolean | null;
  vocal_peak_months: number[];
}

export interface DatasetCredit {
  dataset: string;
  license: string;
  citation: string;
}

export interface SpeciesProfile {
  species_id: number;
  name: string | null;
  binomial_name: string;
  taxonomy: { class: string; family: string };
  /** Its chapter in the field guide. */
  group: string | null;
  conservation_status: string | null;
  size: SpeciesSize;
  ecology: SpeciesEcology;
  gallery: SpeciesImage[];
  credits: DatasetCredit[];
  description: SpeciesDescription | null;
  header_image: SpeciesImage | null;
}
