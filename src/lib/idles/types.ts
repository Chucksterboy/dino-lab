/** Joint coordinates are measured on a 360 × 190 registration grid over the original cutout. */
export interface IdlePart {
  name: string;
  pivot: [number, number];
  outline: number[];
  /** Clockwise degrees, evenly spaced over one loop. */
  angle: number[];
  parent?: string;
  overlap?: number;
  /** The first half of the gum line stays on the skull, the second follows the jaw. */
  mouth?: number[];
  /** Upper tooth base x, y and visible length, measured on the same grid. */
  teeth?: [number, number, number][];
}
export interface IdleRig {
  period: number;
  trimBottom?: number;
  parts: IdlePart[];
}
