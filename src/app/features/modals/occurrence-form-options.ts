export const DETECTION_TYPE_OPTIONS = [
  { label: $localize`:@@sightingOptionVisual:Visual`, value: 'visual' },
  { label: $localize`:@@sightingOptionAuditory:Auditory`, value: 'auditory' },
  { label: $localize`:@@sightingOptionCameraTrap:Camera trap`, value: 'camera_trap' },
  { label: $localize`:@@sightingOptionAcousticSensor:Acoustic sensor`, value: 'acoustic_sensor' },
  { label: $localize`:@@sightingOptionEdna:eDNA`, value: 'edna' },
] as const;

export const EVIDENCE_TYPE_OPTIONS = [
  { label: $localize`:@@sightingOptionNone:None`, value: 'none' },
  { label: $localize`:@@sightingOptionTrack:Track`, value: 'track' },
  { label: $localize`:@@sightingOptionScat:Scat`, value: 'scat' },
  { label: $localize`:@@sightingOptionNest:Nest`, value: 'nest' },
  { label: $localize`:@@sightingOptionPellet:Pellet`, value: 'pellet' },
  { label: $localize`:@@sightingOptionFeather:Feather`, value: 'feather' },
  { label: $localize`:@@sightingOptionCarcass:Carcass`, value: 'carcass' },
  { label: $localize`:@@sightingOptionFoodRemains:Food remains`, value: 'food_remains' },
  { label: $localize`:@@sightingOptionBurrow:Burrow`, value: 'burrow' },
] as const;

export const QUANTITY_OPTIONS = [
  { label: $localize`:@@sightingOptionSingle:Single`, value: 'single' },
  { label: $localize`:@@sightingOptionPair:Pair`, value: 'pair' },
  { label: $localize`:@@sightingOptionSmallGroup:Small group`, value: 'small_group' },
  { label: $localize`:@@sightingOptionLargeGroup:Large group`, value: 'large_group' },
  { label: $localize`:@@sightingOptionHerd:Herd`, value: 'herd' },
  { label: $localize`:@@sightingOptionFlock:Flock`, value: 'flock' },
] as const;

export const SEX_OPTIONS = [
  { label: $localize`:@@sightingOptionUnknown:Unknown`, value: 'unknown' },
  { label: $localize`:@@sightingOptionMale:Male`, value: 'male' },
  { label: $localize`:@@sightingOptionFemale:Female`, value: 'female' },
] as const;
