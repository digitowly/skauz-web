/** Where an animal's page is, such as /discover/animal/strix-aluco. */
export function animalLink(scientificName: string): string {
  return `/discover/animal/${scientificName.trim().toLowerCase().replaceAll(' ', '-')}`;
}

export function scientificNameFrom(slug: string): string {
  return slug.replaceAll('-', ' ');
}
