export const DETECTION_TYPE_OPTIONS = [
  { label: 'Visual', value: 'visual' },
  { label: 'Auditory', value: 'auditory' },
  { label: 'Camera trap', value: 'camera_trap' },
  { label: 'Acoustic sensor', value: 'acoustic_sensor' },
  { label: 'eDNA', value: 'edna' },
] as const;

export const EVIDENCE_TYPE_OPTIONS = [
  { label: 'None', value: 'none' },
  { label: 'Track', value: 'track' },
  { label: 'Scat', value: 'scat' },
  { label: 'Nest', value: 'nest' },
  { label: 'Pellet', value: 'pellet' },
  { label: 'Feather', value: 'feather' },
  { label: 'Carcass', value: 'carcass' },
  { label: 'Food remains', value: 'food_remains' },
  { label: 'Burrow', value: 'burrow' },
] as const;

export const QUANTITY_OPTIONS = [
  { label: 'Single', value: 'single' },
  { label: 'Pair', value: 'pair' },
  { label: 'Small group', value: 'small_group' },
  { label: 'Large group', value: 'large_group' },
  { label: 'Herd', value: 'herd' },
  { label: 'Flock', value: 'flock' },
] as const;

export const SEX_OPTIONS = [
  { label: 'Unknown', value: 'unknown' },
  { label: 'Male', value: 'male' },
  { label: 'Female', value: 'female' },
] as const;
