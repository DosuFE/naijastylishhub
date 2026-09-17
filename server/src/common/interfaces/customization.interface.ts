/**
 * Body measurements captured for made-to-order and custom pieces. All values
 * are in inches, the unit Nigerian tailors quote in.
 */
export interface BodyMeasurements {
  chest?: number;
  waist?: number;
  hips?: number;
  shoulder?: number;
  sleeveLength?: number;
  neck?: number;
  topLength?: number;
  trouserLength?: number;
  thigh?: number;
  ankle?: number;
  bust?: number;
  underBust?: number;
  dressLength?: number;
  height?: number;
}

/** Snapshot of everything a customer personalised on a single line item. */
export interface ItemCustomization {
  measurements?: BodyMeasurements;
  fabricChoice?: string;
  embroideryText?: string;
  embroideryColor?: string;
  styleNotes?: string;
  referenceImageUrls?: string[];
}
