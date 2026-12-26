import { IllustrationName } from '../../components/illustration/illustration.component';
import { AnimalKind } from '../../services/field-guide/field-guide.model';

const NAMES: Record<string, string> = {
  owls: $localize`:@@groupOwls:Owls & night birds`,
  raptors: $localize`:@@groupRaptors:Birds of prey`,
  ducks: $localize`:@@groupDucks:Ducks, geese & swans`,
  grebes: $localize`:@@groupGrebes:Grebes, coots & cormorants`,
  herons: $localize`:@@groupHerons:Herons, storks & cranes`,
  waders: $localize`:@@groupWaders:Waders`,
  sea: $localize`:@@groupSea:Gulls, terns & seabirds`,
  pigeons: $localize`:@@groupPigeons:Pigeons & doves`,
  grouse: $localize`:@@groupGrouse:Grouse, partridges & pheasants`,
  woodpeckers: $localize`:@@groupWoodpeckers:Woodpeckers`,
  cuckoos: $localize`:@@groupCuckoos:Cuckoos, kingfishers & hoopoes`,
  swifts: $localize`:@@groupSwifts:Swallows & swifts`,
  corvids: $localize`:@@groupCorvids:Crows & jays`,
  song: $localize`:@@groupSong:Songbirds`,
  hoofed: $localize`:@@groupHoofed:Deer, wild boar & wild goats`,
  carnivores: $localize`:@@groupCarnivores:Foxes, wolves, bears & cats`,
  mustelids: $localize`:@@groupMustelids:Badgers, martens & otters`,
  squirrels: $localize`:@@groupSquirrels:Squirrels, beavers & marmots`,
  mice: $localize`:@@groupMice:Mice & voles`,
  hares: $localize`:@@groupHares:Hares & rabbits`,
  insect: $localize`:@@groupInsect:Hedgehogs, moles & shrews`,
  bats: $localize`:@@groupBats:Bats`,
  marine: $localize`:@@groupMarine:Seals, whales & dolphins`,
};

export const KIND_NAMES: Record<AnimalKind, string> = {
  birds: $localize`:@@guideBirds:Birds`,
  mammals: $localize`:@@guideMammals:Mammals`,
};

/** Empty for an animal without a group, and for a group this version doesn't know yet. */
export function groupName(group: string | null | undefined): string {
  return NAMES[group ?? ''] ?? '';
}

/** The emblem of a group, or the feather or paw print when there is none. */
export function groupEmblem(
  group: string | null | undefined,
  kind: AnimalKind,
): IllustrationName {
  return groupName(group)
    ? (`group_${group}` as IllustrationName)
    : `group_${kind}`;
}
