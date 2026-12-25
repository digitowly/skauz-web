export type ImageSource = {
  url: string;
  alt: string;
  origin: string;
  photographer: string;
  photographer_url?: string;
  /** The attribution the licence requires; shown instead of origin and photographer. */
  creditLine?: string;
  sourceUrl?: string;
};
