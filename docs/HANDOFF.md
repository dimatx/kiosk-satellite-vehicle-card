# Handoff: vehicle card 0.2.1

Written for whoever picks this up next (human or AI). The todo card (`../kiosk-satellite-todo-card`) is the reference for the plugin workflow, tests and release process; this repo follows it with a files-only plugin instead of Java.

## What this repo is

`dimatx/kiosk-satellite-vehicle-card`: a Kiosk Satellite dashboard plugin with one **Vehicle** card (`ks-vehicle-card`, version `0.2.1`). The tile is a battery ring with its percentage and the vehicle name; tapping opens a popup with the trip or time left, control tiles, charging and climate rows and charge steppers.

- SDK checkout: a clone of `jxlarrea/kiosk-satellite-plugins` (point `KS_PLUGIN_SDK` at it).
- Test on one kiosk you own, never a fleet. Read its remote-admin token at runtime; never print or commit it.

## Decisions already made

- **Files-only plugin.** No `entryClass`, no plugin-level settings, no commands; capability is `dashboard.card`. Needs KS `2026.12.18` (`minAppVersion`).
- **Templates read plain entities** with `state(id)` / `attr(id, name)`. `tools/make_templates.py` generates `assets/cards/vehicle.json` (tile) and `vehicle-details.json` (popup). **Edit the script, not the JSON**; `tests/test_templates.py` checks the files match. Lets run in order, so a let must come after what it reads (the width lets come first in the tile).
- **The tile says only the name and the percentage.** Charging is a static `mdi:lightning-bolt` badge on the ring's lower-right edge (`visible: =charging`), never a word. **Never add a looping channel** (`wave`/`while`): Kiosk Satellite then redraws the whole screen every frame, and on a ThinkSmart a charging car made Home take ~5 s to open (0.2.5). The ring color is the level: green from 50, amber from 10, red below. Colors are Home Assistant color names or skin tokens, never hex.
- **Width tiers** come from `config.grid_options.columns`/`rows` (a card cannot read its pixel width): ring beside the name from 5 columns, over the name at 3-4, ring alone at 2, bare at 1, and `rows == 1` is a compact line. All layouts are the same height whatever the car does, so the root box is centered and neighbouring rings line up.
- **The popup** uses the skin's own `toggle` for charging and climate, steppers (minus, value, plus) for the climate target and the charge limit and current, and tiles for lock, frunk, trunk, flash and honk. **Every action asks for confirmation** except the steppers. Actions are static services (`switch.toggle`, `climate.toggle`, `lock.lock`, `cover.open_cover`, `button.press`, `number.set_value`, `climate.set_temperature`); two-state controls switch by `visible`.
- **Trip and location.** `Trip or arrival` shows the sensor's text as it is, or "Arrives in X" from a timestamp or minutes; `Location` hides it while the car is `home`; a charging car is never driving. Time to full can be a timestamp or hours (`min`/`s` by unit) and reads "1 h 20 min to 80%" with a charge limit.
- **`Range` is a kept but unused setting** (read into a let, shown nowhere). Decide whether to show it somewhere or remove it in a later release; removing it would break cards that set it.
- **Template limit is 64 KB**; the popup is generated with one-space indent (about 45 KB now).

## Local build and test

```powershell
$env:JAVA_HOME='<JDK 17>'
$env:ANDROID_HOME='<Android SDK>'
$env:KS_PLUGIN_SDK='<kiosk-satellite-plugins checkout>'
$env:PYTHONPATH="$env:KS_PLUGIN_SDK\tools;$env:ANDROID_HOME\tools"
python tools/make_templates.py
python "$env:KS_PLUGIN_SDK\tools\build.py" . --android-platform 35 --version 0.2.1
python tests/test_package.py; python tests/test_templates.py; node --test tests/test_appearance.js
```

`test_appearance.js` evaluates the template expressions under Node against fixture entities. CI is `.github/workflows/build.yml` (runs when a release is published).

## Testing on the kiosk without a release

- Install a local build: `POST /api/commands/installPlugin` with `{data: <base64 zip>, trusted: true}` (remove a repository-installed copy first with `removePlugin`).
- Render a dashboard offscreen, which is the reliable way to look at a card: `dashboardPreview` with `{id, view, ratio}` returns a base64 PNG. The `screenshot` command and `adb screencap` show only the home screen for native dashboards. Edit dashboards with `dashboardGet` / `dashboardPut` (`{id, doc}`).
- The popup template is not a card; to preview it, temporarily add a card key that points at `cards/vehicle-details.json` in a scratch copy of the repo.

## Known Kiosk Satellite quirks already handled

- `gap` also precedes hidden children: `ungap()` wraps children after the first in a padded box carrying the child's `visible`, and the first child of a gapped group must never be conditional. `test_appearance.js` enforces it.
- `?? {}` map literals fail to parse; use `?? ''` or `?? 0`.
- An arc's `track` of `transparent` paints the default track over what is under it; use `=alpha(skin.muted, 0)`.
- Lets must come in dependency order.

## Open items

- Not verified on the wall: taps on the toggles, tiles and steppers, and the confirmation dialogs.
- Climate units: Some cars report climate attributes in Fahrenheit. The stepper sends values in the entity's own unit; confirm on a real car.
- Driving state: only the idle value of a trip sensor was seen; try a real trip.
- Ideas: show the range somewhere or drop the setting, TPMS and odometer rows, an optional car image.
