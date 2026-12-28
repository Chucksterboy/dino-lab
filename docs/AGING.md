# Prime and Frail aging in EVRIMA 0.22.198

These times start when growth reaches **100%**. They use the default settings found in Steam build 27525491. The client checks age about once per minute, so the first visible change can come slightly after the calculated boundary. A server may change the defaults.

Open a species profile, set growth to 100% and move the time slider to see the effects. The same control is available per dinosaur in Compare and Combat Arena. In Data table, choose **Aging after 100%** to sort by how long each species keeps full stats.

## Growth before 100%

In the Species library, set **Growth multiplier** below the Growth stage panel. Choose 1×, 1.25× or 2×, or enter a speed from 0.1× to 5×. The library remembers your choice for all playable dinosaurs on this device.

Each quarter of the growth bar uses its own [stage duration](../src/data/raw/native-growth-times.json). The estimate assumes steady progress within each quarter at the selected speed. For example, Allosaurus takes 600 minutes to grow from 0% to 100%, including 220 minutes from 75% to 100%. At 1.25×, those times drop to 480 minutes and 176 minutes. At 2×, they drop to 300 minutes and 110 minutes. The aging times below stay the same.

Food and water estimates cover the time from the selected growth to 100%. Dino Lab divides the remaining seconds by the base time to use 100 units, then multiplies by 100. **Survival** subtracts the reserves you enter to show how much more you need. The estimates assume the base drain rates throughout growth. They exclude diet bonuses, mutations and server changes to food or water use.

## How long each dinosaur keeps its stats

**Decay starts** is the time spent at full stats. **Full decay** includes both that period and the gradual decline. Further aging leaves the listed modifiers at their final values.

| Dinosaur | Prime decay starts | Prime full decay | Frail decay starts | Frail full decay |
|---|---:|---:|---:|---:|
| Allosaurus | 3h | 6h 30m | 2h | 4h 30m |
| Austroraptor | 1h 20m 6s | 2h 53m 33s | 53m 24s | 2h 0m 9s |
| Baryonyx | 1h 58m 30s | 4h 16m 45s | 1h 19m | 2h 57m 45s |
| Beipiosaurus | 1h 6m | 2h 23m | 44m | 1h 39m |
| Carnotaurus | 2h 18m | 4h 59m | 1h 32m | 3h 27m |
| Ceratosaurus | 1h 48m | 3h 54m | 1h 12m | 2h 42m |
| Deinosuchus | 6h 54m 54s | 14h 58m 57s | 4h 36m 36s | 10h 22m 21s |
| Diabloceratops | 2h 19m 30s | 5h 2m 15s | 1h 33m | 3h 29m 15s |
| Dilophosaurus | 1h 48m | 3h 54m | 1h 12m | 2h 42m |
| Dryosaurus | 1h 19m 30s | 2h 52m 15s | 53m | 1h 59m 15s |
| Gallimimus | 1h 37m 30s | 3h 31m 15s | 1h 5m | 2h 26m 15s |
| Herrerasaurus | 1h 37m 30s | 3h 31m 15s | 1h 5m | 2h 26m 15s |
| Hypsilophodon | 33m | 1h 11m 30s | 22m | 49m 30s |
| Kentrosaurus | 1h 57m 54s | 4h 15m 27s | 1h 18m 36s | 2h 56m 51s |
| Maiasaura | 2h 6m | 4h 33m | 1h 24m | 3h 9m |
| Omniraptor | 1h 46m 30s | 3h 50m 45s | 1h 11m | 2h 39m 45s |
| Oviraptor | 1h 31m 30s | 3h 18m 15s | 1h 1m | 2h 17m 15s |
| Pachycephalosaurus | 1h 52m 30s | 4h 3m 45s | 1h 15m | 2h 48m 45s |
| Pteranodon | 1h 21m | 2h 55m 30s | 54m | 2h 1m 30s |
| Stegosaurus | 5h 22m 30s | 11h 38m 45s | 3h 35m | 8h 3m 45s |
| Tenontosaurus | 1h 42m | 3h 41m | 1h 8m | 2h 33m |
| Triceratops | 8h 45m | 18h 57m 30s | 5h 50m | 13h 7m 30s |
| Troodon | 57m | 2h 3m 30s | 38m | 1h 25m 30s |
| Tyrannosaurus | 10h 39m 54s | 23h 6m 27s | 7h 6m 36s | 15h 59m 51s |

## Prime stats at 100% growth

Each pair shows the full Prime value followed by the value at full decay. Weight stays constant. Values use full blood and health with no fractures or mutations. Numbers are rounded here for readability.

| Dinosaur | Weight in kg | Maximum HP | Bite force | Sprint in km/h |
|---|---:|---:|---:|---:|
| Allosaurus | 3,672 | 3,672 → 3,304.8 | 138 → 131.1 | 39.82 → 35.84 |
| Austroraptor | 350 | 350 → 315 | 46 → 43.7 | 48.13 → 43.32 |
| Baryonyx | 2,024 | 2,024 → 1,821.6 | 165 → 156.75 | 34.99 → 31.49 |
| Beipiosaurus | 90 | 90 → 81 | 23 → 21.85 | 32 → 28.8 |
| Carnotaurus | 1,800 | 1,800 → 1,620 | 172.5 → 163.88 | 55.58 → 50.03 |
| Ceratosaurus | 1,950 | 1,950 → 1,755 | 172.5 → 163.88 | 40.32 → 36.29 |
| Deinosuchus | 13,500 | 13,500 → 12,150 | 575 → 546.25 | 18 → 16.2 |
| Diabloceratops | 3,875 | 3,875 → 3,487.5 | 316.25 → 300.44 | 34.2 → 30.78 |
| Dilophosaurus | 977.26 | 977.26 → 879.53 | 97.75 → 92.86 | 47.52 → 42.77 |
| Dryosaurus | 185 | 185 → 166.5 | 23 → 21.85 | 45 → 40.5 |
| Gallimimus | 560 | 560 → 504 | 28.75 → 27.31 | 54 → 48.6 |
| Herrerasaurus | 225 | 225 → 202.5 | 34.5 → 32.78 | 45 → 40.5 |
| Hypsilophodon | 23 | 23 → 20.7 | 2.3 → 2.18 | 39.6 → 35.64 |
| Kentrosaurus | 2,250 | 2,250 → 2,025 | 34.5 → 32.78 | 35.1 → 31.59 |
| Maiasaura | 5,350 | 5,350 → 4,815 | 57.5 → 54.62 | 42.34 → 38.1 |
| Omniraptor | 660 | 660 → 594 | 74.75 → 71.01 | 46.8 → 42.12 |
| Oviraptor | 117 | 117 → 105.3 | 18.7 → 17.77 | 44.58 → 40.12 |
| Pachycephalosaurus | 910 | 910 → 819 | 34.5 → 32.78 | 44.68 → 40.21 |
| Pteranodon | 120 | 120 → 108 | 23 → 21.85 | 37.8 → 34.02 |
| Stegosaurus | 9,281 | 9,281 → 8,352.9 | 57.5 → 54.62 | 29.05 → 26.15 |
| Tenontosaurus | 1,829 | 1,829 → 1,646.1 | 40.25 → 38.24 | 40.71 → 36.64 |
| Triceratops | 12,500 | 12,500 → 11,250 | 1,035 → 983.25 | 23.4 → 21.06 |
| Troodon | 80 | 80 → 72 | 17.25 → 16.39 | 45 → 40.5 |
| Tyrannosaurus | 12,274 | 12,274 → 11,046.6 | 770 → 731.5 | 31.5 → 28.35 |

## Calculation and evidence

The client adds the default hatchling, juvenile, subadult and adult times for the species. That sum is the basis of the aging calculation, even if food or other bonuses changed the actual time spent growing. The [growth records](../src/data/raw/native-growth-times.json) include eight Blueprint overrides across Kentrosaurus, Stegosaurus and Tenontosaurus.

Prime keeps full stats for 30% of that sum and then declines for another 35%. Frail uses 20% and 25% in the installed client. The [Steam announcement](https://store.steampowered.com/news/app/376210/view/762960796751758000?l=english) lists a 25% hold for non-Prime adults. No positive balance row overriding the local 20% value was found. The server’s live settings were unavailable.

During decline, each [stat multiplier](../src/data/raw/native-aging.json) moves linearly from 1 to its final value. Prime attack power, for example, falls to 95%, maximum health falls to 90% and stamina cost rises to 125%. The [calculation](../src/lib/aging.ts) keeps the original growth samples intact.
