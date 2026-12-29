# Species diets

The food snapshot in `src/data/raw/native-foods.json` belongs to EVRIMA 0.22.198, Steam build 27525491. Its client hash matches `native-diets.json`. The desktop app reads this snapshot offline.

## Preferred foods

Each playable's `CarbSources`, `ProteinSources`, `LipidSources` and `BlockedSources` supply the base lists. Resolve the food IDs with the matching build's native `ETIFoodType`. The older asset mappings have shifted enum positions. The food widget uses `ENutrientType` for α carbohydrates, β protein and γ lipids. The numeric values of `ETINutrientType` follow a different order.

Use `DT_FoodLocations` for display names and general habitats. A missing habitat stays blank. The app uses Beipiosaurus for the game's Beipiaosaurus key. Items in all three source lists appear once. This membership says nothing about the amount gained per bite.

## Gateway

The snapshot covers 98 placed `BP_EdiblePlantsSpawnable` actors. Of these, 73 associate species with plant classes, seven are sanctuaries and 18 are additional coastal spawners without a species assignment. For each species, take the union of possible plants in each named region. Use the edible classes' nutrient proportions, including the three trifolium colour overrides. A region filter only narrows these additions. Base foods stay visible.

The app has no live access to active zones. A listed plant can be absent from a particular zone or server. Sanctuary mushrooms have a separate weight test for herbivores and omnivores, inclusive of the species' adult diet threshold. This is independent of the sanctuary sting markers.

## Feeding rules

Check bone, rotten meat, cannibalism and carcass permissions separately from preferred food membership. The additional fresh meat list uses the app's playable and wildlife roster, minus the selected species and preferred prey. It describes potential food from carcasses. It does not predict whether a particular carcass is accessible. Mutation notes describe the optional Cannibalistic and Osteophagic effects. The lists assume default traits.

When updating the snapshot, refresh the species, food names, plant classes and Gateway assignments together. Run `node --import tsx --test tests/diets.test.ts` to check roster coverage, nutrient membership, food permissions and weight boundaries.
