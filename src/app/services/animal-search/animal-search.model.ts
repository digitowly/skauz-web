export interface AnimalSearchResult {
  id: number;
  name: string;
  binomial_name: string;
  thumbnail: string;
  taxonKey: string;
  /** The letter it stands under in the index of the field guide. */
  letter?: string;
  /** Its chapter in the field guide, empty when it is in none. */
  group?: string;
}

export interface AnimalSearchResponse {
  data: AnimalSearchResult[];
}

type ApiAnimal = Omit<AnimalSearchResult, 'taxonKey'> & { gbif_key: string };

export interface AnimalSearchApiResponse {
  data: ApiAnimal[];
}

export function animalFromApi({
  gbif_key,
  ...animal
}: ApiAnimal): AnimalSearchResult {
  return { ...animal, taxonKey: gbif_key };
}
