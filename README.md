# Dino Lab

A Windows desktop companion for **The Isle: EVRIMA**, built with Tauri 2, React and TypeScript. Species data and artwork are bundled locally; no web server or account is needed to use the app.

## Download

Download **[Dino Lab 0.1.41](https://github.com/Chucksterboy/dino-lab/releases/tag/v0.1.41)** for Windows.

- **[Windows installer](https://github.com/Chucksterboy/dino-lab/releases/download/v0.1.41/Dino-Lab-0.1.41-Windows-Setup.exe)**
- **[Portable application](https://github.com/Chucksterboy/dino-lab/releases/download/v0.1.41/Dino-Lab-0.1.41-Windows-Portable.exe)**

## Features

- Browse 23 playable species and eight wildlife entries. Follow weight, HP, bite force and movement from 0–100% growth for each playable species in Prime or Frail condition.
- Choose both combatants, attacks, growth and starting health in **Combat Arena**. Damage and body-hit estimates use the installed build’s attack values, growth curves and supported mutation effects.
- Use **Compare species** to see up to six dinosaurs side by side, including the same species at different growth stages. In **Data table**, sort stats and set growth and condition for one row or several at once.
- Search all 41 mutations by name, effect or species. See unlock conditions, tier values and worked examples for weight-based defense and hunger-based damage. Survival profiles show reserve and recovery times where the game provides the necessary rates.
- See a unique idle animation for each playable species in the library, profiles and Combat Arena. Reduced Motion keeps portraits still. Save favorites and comparison setups locally.
- Explore Gateway offline in **Map**. The whole-island view shows the surveyed forests, rocks, buildings and waterways as soon as the map opens. Paste Asset Location coordinates for yourself and a friend to place two saved pins, measure their distance and zoom in to inspect the scenery.
- Switch Migration Zones, Patrol Zones and Sanctuaries on individually on the left of the map. Zoom in to see named lakes, bridges and tunnel entrances.
- Open **Spawn locations** below the zone switches and choose a dinosaur. Click a numbered area to zoom in or collapse the panel to keep the outlines visible.

**Ctrl K** opens species search. By default, closing the window minimizes Dino Lab to the tray. Click the tray icon to restore the app or choose **Exit Dino Lab** to quit.

## Game data and artwork

Dino Lab uses an offline snapshot of **The Isle: EVRIMA 0.22.164, Steam build 26990233**. The Species Library, Compare, Complete Picture, Mutations and Combat Arena all use data from that build. Installing Dino Lab does not require installing The Isle. A new game patch requires an updated snapshot.

The growth slider selects whole percentages. Base bite damage is the species’ bite balance multiplied by its attack-power curve at the selected growth. A dash marks an unavailable value, including swim speeds under review. Survival times use the stated number of reserve units. Combat counts model repeated hits with the selected conditions. [Data and calculation details](docs/DATA-VALIDATION.md)

Species illustrations are credited separately in the [artwork manifest](src/art-manifest.json). Dino Lab is an independent fan companion.

The Gateway map uses the installed build’s elevation samples, water surfaces and object placements with custom cartographic artwork. [Map survey and art details](tools/map/README.md)

## Development

On Windows, install Node.js, Rust, Microsoft C++ Build Tools and WebView2, then run:

```powershell
npm ci
npm run tauri dev
```

Validation and production packaging:

```powershell
npm test
npm run tauri -- build --features custom-protocol
```

The Tauri build validates and stages Vite output into an isolated `desktop-dist` snapshot. Do not mutate that folder during a native build. Generated binaries and local build/preview outputs are excluded from Git; Windows downloads are attached to Releases.

The browser development preview is available through `npm run dev` at `http://127.0.0.1:1420`.

## Releases and update checks

The app uses stable Releases from **[Chucksterboy/dino-lab](https://github.com/Chucksterboy/dino-lab)**. Newer published versions appear in the Updates dialog; checks require no GitHub sign-in. Updater-enabled builds offer **Update now** for a newer release with a verified Windows installer. Download progress stays visible; Dino Lab fully exits only after preparation succeeds, then a helper opens normal Windows setup. Versions through 0.1.10 need one manual upgrade from GitHub to gain this workflow.

See [the publishing guide](docs/UPDATES.md) and [Windows build verification](docs/NATIVE-VERIFICATION.md).
