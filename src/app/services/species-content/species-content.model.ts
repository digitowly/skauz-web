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
  source_url: string | null;
  credit_line: string | null;
}

export interface SpeciesProfile {
  species_id: number;
  binomial_name: string;
  description: SpeciesDescription | null;
  header_image: SpeciesImage | null;
}
