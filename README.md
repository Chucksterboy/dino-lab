# Dino Lab

A Windows desktop companion for **The Isle: EVRIMA**, built with Tauri 2, React and TypeScript. Species data and artwork are bundled locally; no web server or account is needed to use the app.

## Download

Download **[Dino Lab 0.1.65](https://github.com/Chucksterboy/dino-lab/releases/tag/v0.1.65)** for Windows.

- **[Windows installer](https://github.com/Chucksterboy/dino-lab/releases/download/v0.1.65/Dino-Lab-0.1.65-Windows-Setup.exe)**
- **[Portable application](https://github.com/Chucksterboy/dino-lab/releases/download/v0.1.65/Dino-Lab-0.1.65-Windows-Portable.exe)**

## Features

- Click the palette beside **Dino Lab** to choose from ten animated themes. Your choice is saved across restarts. Choose **Restore original** to return to the classic green theme.
- Browse 24 playable species and eight wildlife entries. Follow weight, HP, bite force and movement from 0–100% growth for each playable species in Prime or Frail condition.
- Open **Diets** in any playable species profile to find preferred foods by nutrient, filter zone plants by region and check feeding restrictions. [How diets work](docs/DIETS.md)
- Set your server’s **Growth multiplier** in the Species library to estimate time, food and water needed to reach full growth. Choose 1×, 1.25× or 2×, or enter a custom speed. [How growth estimates work](docs/AGING.md#growth-before-100)
- Open **Capabilities** for [species-specific mechanics](docs/CAPABILITIES.md), including buck strength, attack timing, stamina costs and cooldowns. The [Ceratosaurus guide](docs/CERATOSAURUS.md) also shows how much food you need to vomit at your current growth and condition.
- Open **Patch notes** above Updates to compare weight, sprint speed and bite force against each dinosaur’s previous Prime peaks. Growth and condition change the current values. The tab also covers gameplay and Gateway changes.
- In Baryonyx’s **Capabilities** or **Combat Arena**, switch on **Sharpened claws** to see how the underwater strike changes. Each fighter has a separate switch.
- At 100% growth, adjust time to explore [aging for each species](docs/AGING.md). The data table lists hold and decay times for both conditions.
- In **Combat Arena**, choose attacks, hit spacing and each target’s movement. Compare direct damage, estimated bleeding and remaining HP. Expand **Damage over time** to see each hit and the loss that follows it. **Mutations and bleeding** controls pre-existing blood loss, resistance, food, water and stamina.
- Use **Compare species** to see up to six dinosaurs side by side, including the same species at different growth stages. In **Data table**, sort stats and set growth and condition for one row or several at once.
- Search all 41 mutations by name, effect or species. See unlock conditions, tier values and worked examples for weight-based defense and hunger-based damage. Survival profiles show reserve and recovery times where the game provides the necessary rates.
- Watch [species-specific animations](docs/PORTRAIT-MOTION.md) in the library, profiles and Combat Arena. Gallimimus stands still. Turn on Reduced Motion to keep all portraits still. Save favorites and comparison setups locally.
- Explore Gateway offline in **Map**. The whole-island view shows the surveyed forests, rocks, buildings and waterways as soon as the map opens. Paste Asset Location coordinates for yourself and a friend to place two saved pins, measure their distance and zoom in to inspect the scenery.
- Toggle migration zones, patrol zones and sanctuaries on the left of the map. Each switch matches its layer’s colour and fills in when active. Zoom in to see named lakes, bridges and tunnel entrances.
- Turn on **Gastroliths** to find exposed gravel across Gateway. Zoom in for a closer look and check for the forage prompt in game.
- Open **Spawn locations** below the zone switches and choose a dinosaur. Click a numbered area to zoom in or collapse the panel to keep the outlines visible. Baryonyx has eight spawn areas and an optional layer for possible claw sharpening trees.

Use the side buttons on your mouse or **Alt + Left** and **Alt + Right** to go back and forward between tabs, species profiles and sections. **Ctrl + K** opens species search.

Open **Preferences → Keybinds** to change navigation, number entry, slider, map and Night mode shortcuts. Click a binding and press the new keys. **Esc** cancels recording. Slider and map shortcuts work when the corresponding control has focus. Your choices are saved on this device.

By default, closing the window minimizes Dino Lab to the tray. Click the tray icon to restore the app or choose **Exit Dino Lab** to quit.

## Night mode (Windows preview)

**Apply selected preset** uses the four saved values in the selected slot without screen capture. Your previous settings start in **Preset 1**. Adjust gamma, brightness, contrast and warmth, then use **Save to** or **Update** on any slot to save and select it. Select a saved card to load its settings again. All three slots and the selection survive restarts. Unsaved edits stay out of the manual shortcut.

Select **Auto** and choose the darkest square you can distinguish from black for a suggested starting point. Save those levels to a slot to keep them. Changing slots leaves the shadow test and adaptive calibration alone.

**Start adaptive mode** adjusts the display as the lighting changes. While active, Dino Lab samples The Isle’s window about once a second with Windows Graphics Capture. It filters brief flashes, gradually adjusts gamma, brightness and contrast, and returns to the original colours in daylight. Frames stay in memory and are never saved or transmitted. Live readings leave your preset intact.

Each button turns on its own shortcut for this session. You can also tick a shortcut to enable it without starting the mode. The defaults are **Ctrl + Shift + F8** for manual and **Ctrl + Shift + F9** for adaptive. Choose a different function key for each if you prefer. With The Isle in front, press the shortcut to toggle that mode. Switching modes restores the original colours before applying the other adjustment. Use the stop button or clear the checkbox to disable a mode and its shortcut.

The change affects the whole game monitor. Switching away releases capture and pauses the change. Returning to the same game window resumes it. Exit Dino Lab from the tray to stop both modes. HDR, advanced colour and mirrored displays are unsupported. Some drivers and full-screen modes override Windows colour adjustments. Check your server’s rules before use.

## Game data and artwork

Dino Lab uses an offline snapshot of **The Isle: EVRIMA 0.22.198, Steam build 27525491**. The Species Library, Compare, Data table, Mutations and Combat Arena all use data from that build. Installing Dino Lab does not require installing The Isle. A new game patch requires an updated snapshot.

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
