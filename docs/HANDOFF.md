# Handoff: vehicle card 0.1.0

Written for whoever picks this up next (human or AI). The todo card (`../kiosk-satellite-todo-card`) is the reference for the plugin workflow, tests and release process; this repo follows it with a files-only plugin instead of Java.

## What this repo is

`dimatx/kiosk-satellite-vehicle-card`: a Kiosk Satellite dashboard plugin with one **Vehicle** card (`ks-vehicle-card`, version `0.1.2`). It shows a car's battery ring, charging state, time to full / range on the tile, and a details popup with charging, climate, lock, frunk/trunk, flash and honk controls.

- Repo dir: `C:\Users\dimatokar\repos\OpenCode-Dima\kiosk-satellite-vehicle-card`
- SDK checkout: `C:\Users\dimatokar\repos\OpenCode-Dima\kiosk-satellite-plugins`
- Test kiosk: **His office** only (`192.168.27.112:2324`, KS `2026.12.19`, ADB `adb-HUA0BPDK-M3fjuG._adb-tls-connect._tcp`). Do not install on any other kiosk without Dima's OK.
- Credentials: read the kiosk token at runtime from `%USERPROFILE%\.ks-fleet\tokens.json`; never print or commit it. Use `Invoke-KioskApi` from `C:\Users\dimatokar\repos\ShyMoose-Workspace\scripts\kiosk-satellite\KioskFleet.psm1` if convenient.

## Decisions already made

- **Files-only plugin.** Manifest has no `entryClass`, no plugin-level `settings`, no `commands`; `capabilities` is `["dashboard.card"]`. `build.py` skips javac/d8 and the package has no `plugin.jar`. Needs KS >= `2026.12.18` (`minAppVersion`), `minAndroidSdk` 24.
- **Templates read plain entities** via `state(id)` / `attr(id, name)`; there is no card-data publish and no `data.<plugin>`. `tools/make_templates.py` generates `assets/cards/vehicle.json` (face) and `assets/cards/vehicle-details.json` (popup). Edit the script, not the JSON. One-space indent is required to keep the popup under the host's 64 KB template limit (2-space indent was ~72 KB).
- **Card is named "Vehicle"** (`key: vehicle`, group `controls`, icon `mdi:car-electric`, size `{columns: 12, rows: "auto"}`, popup `{template: cards/vehicle-details.json, name: Vehicle, icon: mdi:car-electric}`). 19 settings, all explicit entity pickers by role; `vehicle_name` text defaults to "". `battery_level` being set is what `configured` means; with no entities the tile says "Pick a battery sensor in settings".
- **Tile is read-only**; tapping opens the popup. No car image in v0.1. TPMS/odometer and extra rows deferred to v0.2.
- **Actions are static services** in `tap`/`on_change` (`lock.lock`, `lock.unlock`, `switch.turn_on/off`, `number.set_value`, `cover.open_cover/close_cover`, `button.press`, `climate.turn_on/off`, `climate.set_temperature`); each control is two-state by `visible` expressions. Confirmations on `lock.unlock`, `lock.lock`, flash, honk only.
- **Frunk/trunk accept `cover` or `button`.** A `cover` shows Open/Close by state; a `button` shows Open only. `button` and `flash`/`honk` readiness allows state `unknown` (buttons stay `unknown` until pressed); covers require a real state.
- **Charge limit / charge current accept `number` or `sensor`.** A `number` gets a slider using the entity's `min`/`max`/`step`/unit attributes (fallback 50-100 %, 0-48 A); a `sensor` shows as a read-only details row.
- **No public rollout yet.** No Community Plugins submission, no vault note, no optional docs screenshots without Dima's OK. Do not file upstream issues without Dima's OK.

## Local build and test

```powershell
$env:JAVA_HOME='C:\Program Files\Microsoft\jdk-17.0.21.103-hotspot'
$env:ANDROID_HOME='C:\Users\dimatokar\AppData\Local\Android\Sdk'
$env:KS_PLUGIN_SDK='C:\Users\dimatokar\repos\OpenCode-Dima\kiosk-satellite-plugins'
$env:PYTHONPATH="$env:KS_PLUGIN_SDK\tools;$env:ANDROID_HOME\tools"
python "$env:KS_PLUGIN_SDK\tools\build.py" . --android-platform 35 --version 0.1.2
python tests/test_package.py
python tests/test_templates.py
node --test tests/test_appearance.js
```

`test_package.py` needs the built zip in `dist/`. `test_appearance.js` uses Node's built-in `node:test` (Node 26 here) and evaluates the template expressions against fixture entities. CI is `.github/workflows/build.yml`; it runs on a `vX.Y.Z` tag (mirrors the todo workflow without the Java-specific tests).

## Test entities (His office / Home Assistant)

"Three" is a Tesla Model 3; a parallel "Model 3"/"Model Y" set exists for the other car. The README examples use these entity IDs:

- `sensor.three_battery_level` (%), `sensor.three_battery_range` (mi), `sensor.three_charging` (enum `starting`/`charging`/`stopped`/`complete`/`disconnected`/`no_power`), `sensor.three_time_to_full_charge` (timestamp; `unavailable` when idle)
- `switch.three_charge`, `number.three_charge_limit` (80, 50-100 step 1, %), `number.three_charge_current` (48 A, 0-48 step 1)
- `sensor.three_charger_power` (kW), `sensor.three_charge_rate` (mph), `sensor.three_charge_energy_added` (kWh), `sensor.three_charger_voltage` (V), `sensor.three_charger_current` (A)
- `lock.three_lock`, `climate.three_climate` (hvac `heat_cool`/`off`; min_temp 59, max_temp 82.5, temperature 69, target_temp_step likely 0.5/1), `cover.three_frunk`, `cover.three_trunk`, `button.three_flash_lights`, `button.three_honk_horn`
- Also available if wanted later: `cover.three_windows`, `cover.three_charge_port_door`, `switch.three_sentry_mode`, `switch.three_defrost`, `button.three_wake`, `sensor.model_3_odometer`, TPMS sensors, inside/outside temperature sensors.

**Climate units to verify on device:** Tesla climate attributes are in native Fahrenheit (59 / 82.5 F for this car) even when Home Assistant displays Celsius. The stepper sends the numeric value from the entity attributes in entity units. Check the on-device result; if Home Assistant expects a converted unit in the service call, convert in the stepper expressions or document the limitation.

## Remote install on His office

1. Push the repo and create a GitHub release `v0.1.0` (tag `v0.1.0`) so CI builds the zip; wait for CI and download `dist/ks-vehicle-card-0.1.0.zip` or use the release asset.
2. On the kiosk: `POST /api/commands/previewPluginRepository` with the repo URL, retry until the returned `releaseTag` matches `v0.1.0` (can lag ~1 minute), then `POST /api/commands/installPluginRepository` with `{previewId, trusted: true}`.
3. Verify the installed package SHA-256 against the release asset.
4. Add a test dashboard with a Vehicle card configured for "Three" via `dashboardGet` / `dashboardPut` / `dashboardEdit` (or the UI), open it, and verify the tile and popup.
5. Screenshots: `adb -s <serial> shell screencap -p /data/local/tmp/x.png` then `adb pull` (do not use `adb exec-out`, it corrupts PNGs). The remote `screenshot` command returns base64 JPEG. Check `/api/logs` for expression errors and the red error text in the dashboard editor.
6. Clean up the test dashboard when done, or leave it if Dima wants it.

## Known Kiosk Satellite quirks already handled

- `align: stretch` on a `row` blanks an auto-height card (not used on rows).
- `gap` also precedes hidden children: `ungap()` wraps children after the first in a padded box carrying the child's `visible`, and no first child in a gapped group may be conditional. Keep this rule when editing `make_templates.py`; `test_appearance.js` enforces it.
- `?? {}` map literals fail to parse in the expression language; use `?? ''`, `?? 0`, or expressions.
- No expression-valued `perform_action`; use static services and two-state visibility.
- Auto-height cards on Tabs draw two rows tall on a tab's first draw after a dashboard save/restart until opened; a `vertical-stack` or fixed row count avoids that.

## Open items / next steps

- [x] Repository scaffolded, templates generated, icon drawn, tests written and passing locally.
- [x] Initialize git, commit, create public repo `dimatx/kiosk-satellite-vehicle-card`, push.
- [x] Tag and release `v0.1.2`; confirm GitHub Actions is green.
- [x] Install on His office, verify package SHA, add a "Three" card, check tile and popup on-device, inspect logs.
- [ ] Verify climate stepper units on device; fix if needed and bump patch. (pending device test)
- [x] Update README/CHANGELOG/handoff with anything learned from the device test.
- [x] Ask Dima before follower rollout, Community Plugins submission, adding screenshots to `docs/`, or writing a vault note (pattern: `knowledge-personal\skills\kiosk-satellite-fleet\notes\battery-card.md`).
- [ ] v0.2 ideas (not started): TPMS and odometer extra detail rows, optional car image, extra configurable rows; decide settings shape.
