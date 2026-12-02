export type State = 'Prime' | 'Frail';
export type Diet = 'Carnivore' | 'Herbivore' | 'Omnivore' | 'Scavenger';
export type SpeciesKind = 'playable' | 'wildlife';
export type MetricGroup = 'core' | 'movement' | 'survival' | 'recovery';

export interface DataSource {
  id: string;
  title: string;
  url: string;
  patch: string | null;
  capturedAt: string;
  description: string;
}

export interface Metric {
  key: string;
  label: string;
  unit: string;
  group: MetricGroup;
  sourceColumn: string;
  description?: string;
  uncertain?: boolean;
}

export interface Sample {
  growth: number;
  state: State;
  stage: string;
  sourceId: string;
  peak: boolean;
  evicted: boolean;
  values: Record<string, number | null>;
  attackPower?: number;
  defensePower?: number;
  /** Per-stat provenance where the active value comes from a different source than the raw sample. */
  valueSources?: Record<string, string>;
  /** Exact source text. Blank source cells remain empty strings here. */
  raw: Record<string, string>;
}

export interface Mechanic {
  id: string;
  name: string;
  chart: string;
  mode: 'threshold' | 'multiplier' | 'absolute';
  value: number | null;
  /** Original native damage and bite values for exact growth scaling. */
  baseDamage?: number;
  baseBite?: number;
  minGrowth: number;
  color: string;
  description: string;
  sourceId: string;
  raw: Record<string, string>;
}

export interface Species {
  id: string;
  name: string;
  aliases: string[];
  kind: SpeciesKind;
  diet?: Diet | null;
  nativeTable?: string;
  nativeBindings?: Record<string, string>;
  sanctuary?: Record<State, SanctuaryMarker[]>;
  samples: Sample[];
  mechanics: Mechanic[];
}

export interface SanctuaryMarker {
  kind: 'sting' | 'swarm';
  weightKg: number;
  growth: number;
}

export interface Dataset {
  schemaVersion: number;
  buildId: number;
  patch: string;
  importedAt: string;
  sources: DataSource[];
  metrics: Metric[];
  species: Species[];
  caveats: string[];
  counts: {
    playable: number;
    wildlife: number;
    nativeRows: number;
    mechanics: number;
  };
}
