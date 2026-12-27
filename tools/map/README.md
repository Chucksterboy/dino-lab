# Gateway cartography

The Map tab bundles a local survey of EVRIMA Gateway from Steam build 27525491. The relief, land cover, architectural drawings and illustrated symbols share one Unreal coordinate frame. The app loads nearby tiles on demand.

This refresh surveyed the persistent map and 8,432 streamed cells. It includes 39 changed landscape sections, the dome entrances and river approach, new dockyard structures, revised Coastal03 migration limits and the new Baryonyx spawn areas. The atlas looks through the glass panes of the dome while retaining the structural frame. The north, lower and river gates are labelled using their paired door frames. These locations describe the structures without predicting whether a gate will open during play.

## Registration

Longitude is Unreal X, latitude is Unreal Y, and altitude is Unreal Z. Values are centimetres. East is right and map north is up. The in-game status screen's copy action in `WBP_MyDinosaurProfile` writes latitude, longitude and altitude in that order. An explicitly labelled X/Y/Z triple follows the Unreal axes.

The landscape starts at (−609600, −609600) and spans 8,128 quads on each axis. Each quad is 150 cm. All 505,920 shared edge samples agreed across the 1,024 sections. The atlas adds a 48 m ocean margin. Packed placement positions have a 1.17 cm encoding step. Widths, heights and yaw are quantized separately for drawing.

## Local asset pipeline

The atlas uses a read-only capture of the installed game. Architecture and rocks use the complete package and export path of each placed mesh. The survey composes the instance, component and parent transforms, including elevation, pitch, roll and signed scale. Hidden components and unresolved proxy geometry are omitted.

```sh
# Run CaptureWaterfalls(provider, surfaceDirectory) from capture-waterfalls.csx in the survey host.
python tools/map/waterfall-surfaces.py <capture>/surface
python tools/map/refresh-density.py <previous-capture> <capture>
python tools/map/render-gateway.py <capture> public/map
python tools/map/shoreline.py <capture> public/map
python tools/map/structure-tiles.py <capture>/surface public/map --palette
python tools/map/rock-textures.py <capture>/surface/geology
dotnet run --project tools/map/RenderStructures.csproj -c Release -- <capture>/surface --geology
python tools/map/uplands.py <capture>/surface public/map
python tools/map/structure-tiles.py <capture>/surface public/map --geology
python tools/map/foliage.py select <capture>/surface
# Run capture-foliage.csx in the survey host before preparing the overhead views.
python tools/map/foliage.py plan <capture>/surface
dotnet run --project tools/map/foliage/RenderCanopies.csproj -c Release -- <capture>/surface/foliage
python tools/map/foliage.py atlas <capture>/surface public/map
python tools/map/pack-gateway.py <capture>/surface public/map
dotnet run --project tools/map/RenderStructures.csproj -c Release -- <capture>/surface
python tools/map/structure-tiles.py <capture>/surface public/map
python tools/map/check-surface.py <capture>/surface public/map
python tools/map/pack-art.py <botanical-sheet.png> <ground-sheet.png> public/map
node tools/map/bake-overview.mjs <capture>/overview
python tools/map/overview-pyramid.py <capture>/overview public/map
node tools/map/spawn-areas.mjs <actor-dump.ndjson> src/data/gateway-spawns.json
```

The offline tools use NumPy, Pillow, ContourPy, OpenCV, Node.js and the .NET SDK. The capture directory provides these inputs.

Run `CaptureGeology(provider, surfaceDirectory)` from `capture-geology.csx` in the mounted CUE4Parse survey host to refresh the geology inputs.

Tree and shrub placements select a top-down render of their referenced mesh, material sections and masked leaf textures. The capture has 93 plant meshes and 251 views. The renderer selects a view by local tilt and applies the individual placement’s dimensions and heading. Grass tufts still use the illustrated grass cell.

The overview baker uses the close-up renderer and waits for every local scenery asset before exporting each tile. Its 32 × 32 tiles cover Gateway at 50 cm per pixel. The lower zoom levels and the initial island image are downsampled from that survey. In close-up views, the worker retains recently painted sections and refreshes the sections affected when another scenery asset finishes loading.

The detailed place names use the community coordinate calibration. The landmark exporter registers bridge labels against placed bridge decks and checks surface-water labels against Gateway’s shoreline. [NERF Gateway map](https://nerfofficial.org/map)

The zone capture reads the shipped actor names and active scene components from the persistent map and its streamed cells. The zone exporter projects sphere radii, rotated box corners and authored spline polygon vertices into world coordinates. It excludes standalone advanced food spawners. These boundaries describe eligible areas. The server controls activation.

The spawn exporter pairs each `BP_SpawnBounds_C` with its referenced `SpawnZone` box in the same package. It reads the scaled extents, yaw and character classes and filters the results to the playable roster. Build 27525491 contains 13 named boxes and 116 associations across the 24 playable species in Dino Lab. Eight boxes include Baryonyx. The numbered marks identify possible areas. The box centres do not predict the exact spawn point or live server availability.

The optional Baryonyx layer follows the [patch notes](https://store.steampowered.com/news/app/376210/view/762960796751758000?l=english) for sharpening trees. The survey uses redwood and kapok tree meshes and interprets “largest acacia” as `SM_AcaciaKoa_Elder`, the tallest acacia stage in this capture. These are possible interaction sites. The cooked ability supplies no per-trunk availability flag. Only trees in the visible vegetation pass with dry trunk pivots are included. The layer groups nearby trees when zoomed out and uses one placed trunk per group.

The optional `sharpening.bin` file loads when the layer is enabled. Its five-byte records contain unsigned little-endian X and Y coordinates across the atlas span, followed by one byte for species (1 for redwood, 2 for kapok and 3 for elder acacia). Sorting by X lets the renderer skip offscreen columns. The current file contains 46,239 redwoods, 13,143 kapoks and 8,708 elder acacias.

```sh
python tools/map/landmarks.py <community-label-registry.js> <capture>/surface src/data/gateway-landmarks.json
python tools/map/zone-footprints.py <capture>/zones/native-zones.ndjson src/data/gateway-zones.json
```

| File | Content |
| --- | --- |
| `sections.tsv`, `height/<export>.dat` | Gateway landscape export index, section base X and Y, and the 255 × 255 unsigned little-endian samples from each component's cooked height field |
| `main-names.txt`, `water.ndjson` | Main-world export names and relative transforms, surface type, spline parameters and spawn-volume positions. Lake and mud surfaces intersect the terrain at their own altitudes. |
| `forest-density.png` | Forest-floor shading. When updating an existing survey, apply the difference in smoothed tree density between captures to preserve unchanged colours. |
| `surface/keys.json`, `surface/world.bin` | Exact mesh object paths and placements. Each record contains a little-endian uint16 mesh index followed by ten float32 values for position XYZ, quaternion XYZW and scale XYZ. |
| `surface/catalog.json`, `surface/meshes/<id>.bin` | Local bounds and geometry from the referenced export. Each architectural mesh stores int32 vertex and index counts, float32 XYZ vertices and int32 triangle indices. |
| `surface/waterfalls/` | Placed waterfall and river-ledge meshes, material sections and projected water heights. Where river sections overlap, the highest visible water surface determines the shoreline. |
| `surface/geology/` | Per-mesh first available render LOD, UV0, vertex normals, triangle sections, material texture names and cooked base-colour mip data. The rock capture includes Gateway's nature rock and cave mesh folders, developer biome rocks and the placed salt stone. |

Terrain tiles are 512 px and the full relief is 8,192 px across. The shoreline derives from the intersection of water and terrain at the same 1.5 m sampling interval. The renderer clips vegetation and geology to dry land, including islands. The inland mask in `bank-cm.npy` accounts for pixel centres and elevation samples at the edges. The foliage packer measures each canopy against that boundary and omits plants that would be heavily clipped. This leaves the water raster intact.

Architecture is rasterized at 12.5 cm per pixel against terrain height and a depth buffer so the highest exposed surface wins. The paths in `waterfront.json` identify bridges, raised dock components, aquatic fencing and associated structures that may cross water. They must still clear the local water surface. Authored openings in broken fence meshes stay open. A sparse tile pyramid carries those drawings to smaller scales. Region names use the game's spawn volumes.

At detailed zoom levels, the rock layer projects the native triangles, rotation and scale of each dry-centred placement at 25 cm per pixel. Each triangle uses the base-colour texture assigned to its material section. Shared materials use their reference colour layer. Lighting is baked for the atlas using transformed vertex normals and surrounding surface heights. Mountain relief uses the game landscape's 1.5 m elevation samples to shade ridges and sheltered gullies. The offline atlas does not simulate live weather, wetness or the game's dynamic material blends.

The rock pyramid groups each 4 × 4 block of WebP tiles in a single local file. Its first 17 little-endian uint32 values give the start and end byte offsets for the 16 row-major slots. Equal offsets mark an empty slot. Trees and undergrowth are culled wherever the exposed rock surface covers their crowns.

## Artwork prompts

<details><summary>Botanical and rock symbols</summary>

Create a production-ready game cartography sprite atlas, a single square RGBA sheet of exactly nine separate objects on genuine transparent alpha arranged in a uniform 3 columns × 3 rows grid. The center of each object is at the exact center of its equally sized cell. Keep generous transparent space all around each object, every full object completely inside its cell with no overlap. No text, labels, lines, dividers, backdrops or checkerboard. Perfect orthographic straight-down view (camera looking directly at the ground, no horizon or sides). Rich natural daylight from upper left, subtle self-shadow, high-resolution photographic microdetail, vivid but earthy emerald, jade, olive and chartreuse. This is for a polished natural-history terrain atlas of a subtropical dinosaur island. TOP ROW from left to right: broad mature jungle tree crown with irregular branching and hundreds of individual leaves in natural clusters; starburst coconut palm crown with long separated graceful feathered fronds; mature conifer / coast redwood crown with dense staggered needle branches. MIDDLE ROW: a leafy emerald shrub with varied small leaves; one striking botanical tree fern with lacy fronds and visible rachis; irregular weathered grey granite rock cluster with subtle ochre seams and moss, realistic fissures. BOTTOM ROW: mixed short wild grasses and delicate reeds as one isolated tuft; sunlit acacia tree crown with loose asymmetrical canopy and light penetrating gaps between the branches; a layered fan palm crown with distinct broad fan leaves. Botanical field-survey realism, finely etched leaf textures. Objects occupy roughly 80 percent cell width. Draw only the items, no ground plane.

</details>

<details><summary>Ground surfaces</summary>

Generate an original material atlas for a high-resolution hand-built digital island nature map. One square image with exactly TWO COLUMNS and TWO ROWS of perfectly axis-aligned, edge-to-edge SQUARE top-down orthographic ground material samples. Every quadrant is a fully independent seamless repeatable photorealistic 2 metre by 2 metre scan-like surface. Absolutely no borders, gutters, lettering, large shapes or cast shadows. TOP LEFT: dense fine short tropical meadow grass, blades pointed in many directions, with tiny scattered clover, muted natural mid-green. TOP RIGHT: jungle understory ground, fine brown dead leaves, a few pale broken sticks, dark humus, deep earth and green moss. BOTTOM LEFT: light buff tropical beach sand with soft irregular miniature ripples, a few grains of shell and warm speckles. BOTTOM RIGHT: weathered mountain stone and gravel, mossy grey fine rocky texture with small irregular cracks in slate and granite and tiny pebbles. Very fine microdetail from overhead, even flat lighting across entire material, homogeneous overall colour and brightness in each quadrant. Textures fill every pixel of each cell. No transitions between cells. No sky, water, trees or plants that protrude from the ground, no diagrams or UI. Each individual quadrant intended for tiled use.

</details>

## Gastroliths

In build 27525491, grazing checks the physical surface under the dinosaur. `PM_Gravel` maps to surface 19. Each landscape collision section has a local table of physical materials and a 254 × 254 grid of indices. Only 258 of the 1,024 sections use gravel. The resulting 1,122,985 cells are ground samples, not separate pickups.

Run `CaptureGastroliths(provider, captureDirectory)` from `capture-gastroliths.csx` in the survey host, then run `python tools/map/gastroliths.py <capture> public/map` after generating the shoreline and both surface rasters. The generator checks each cell centre for dry land and uses the rock and structure rasters to exclude covered ground. This is a visibility estimate. Overhangs can hide usable ground, and the in-game interaction prompt determines whether a spot works.

The detailed layer follows 511,355 exposed 1.5 m cells. The two smaller scales group nearby cells for visibility. All three use the same atlas origin, include the 32-cell margin, and preserve holes in the highlighted areas. The map loads these outlines only when the layer is enabled.

## AI spawn areas

The AI Spawns filter uses a separate survey of the 53 Gateway `BP_AIZoneManager_C` actors in build 27525491. The map pairs each manager with its own scene root and referenced `ZoneBoundarySpline`. Match each entry in `SpawnerSetup` to the character package and class by their name-map indices. Check that the class agrees with the package name. The generic reader in this build reports incorrect object references for soft class paths. The 100 entries have empty targeted-location arrays. Deduplicate repeated species within a zone, including the duplicate goat configuration. Group the three Psittacosaurus variants under one filter.

In `src/data/gateway-ai-spawns.json`, x and y are the actor origin in Unreal centimetres. Each curve row contains the knot followed by the two controls for the segment toward the next knot. Convert unit-spaced Hermite tangents to Bézier controls by adding one third of the outgoing tangent to the current knot and subtracting one third of the incoming tangent from the next. Apply the scene transform before rounding to centimetres. Exports 1334 and 1336 have no readable boundary points and keep an empty curve. Orange rings identify these origins. The map describes possible areas. Runtime activity and exact animal positions depend on the server.
