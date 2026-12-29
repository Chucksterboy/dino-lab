import capture from '../data/raw/native-foods.json';
import { species, type Species } from '../data';

export const nutrients = [
  { key: 'carbs', symbol: 'α', name: 'Carbohydrates' },
  { key: 'protein', symbol: 'β', name: 'Protein' },
  { key: 'lipids', symbol: 'γ', name: 'Lipids' },
] as const;

type Nutrient = typeof nutrients[number]['key'];
type FoodRules = Record<Nutrient, string[]> & {
  blocked?: string[];
  juvenileKg?: number;
  carcasses?: boolean;
  bones?: boolean;
  cannibal?: boolean;
  rotten?: boolean;
};
export type Food = { name: string; habitat?: string };
const foods: Record<string, Food> = capture.foods;
const diets: Record<string, FoodRules> = capture.diets;
const alphabetical = (a: Food, b: Food) => a.name.localeCompare(b.name);

export function dietFor(specimen: Species, weight: number | null, region = '') {
  const rules = diets[specimen.id];
  if (specimen.kind !== 'playable' || !rules) return null;

  // A nutrient assignment alone doesn't grant permission to eat bones.
  const allowed = (key: string) => !rules.blocked?.includes(key) && (key !== 'Bones' || rules.bones);
  const shared = rules.carbs.filter(k => allowed(k) && rules.protein.includes(k) && rules.lipids.includes(k));
  const areas = capture.areas.filter(a => a.species.includes(specimen.id));
  const selected = areas.filter(a => !region || a.area === region);
  const groups = nutrients.map(nutrient => {
    const keys = rules[nutrient.key];
    const regular = keys.filter(k => allowed(k) && !shared.includes(k)).map(k => foods[k]).sort(alphabetical);
    // Only show regions from this species' spawners. A plant may grow elsewhere too.
    const regional = new Map<string, string[]>();
    for (const area of selected) {
      for (const k of area[nutrient.key]) {
        if (!allowed(k) || keys.includes(k)) continue;
        const habitats = regional.get(k) ?? [];
        habitats.push(area.area);
        regional.set(k, habitats);
      }
    }
    const plants = Array.from(regional, ([k, habitats]) => ({
      name: foods[k].name, habitat: habitats.join(', '),
    })).sort(alphabetical);
    return { ...nutrient, regular, plants };
  });

  const preferred = new Set(nutrients.flatMap(({key}) => rules[key].map(k => foods[k].name)));
  const otherMeat = rules.carcasses ? species
    .filter(s => s.id !== specimen.id)
    .map(s => s.id === 'seaturtle' ? foods.Seaturtle.name : s.name)
    .filter(name => !preferred.has(name)) : [];
  const mushroom = rules.juvenileKg == null ? null : {
    name: foods.JuvMushroom.name,
    limit: rules.juvenileKg,
    eligible: weight == null ? null : weight <= rules.juvenileKg,
  };
  return {
    groups, shared: shared.map(k => foods[k].name), otherMeat, mushroom,
    regions: areas.map(a => a.area), rules,
  };
}
