# Vehicle card for Kiosk Satellite

Your Home Assistant car on a Kiosk Satellite dashboard. See the battery at a glance, then tap for the trip, charging and the controls you use on the wall.

[![Install in Kiosk Satellite](https://kiosksatellite.com/img/badges/plugin-add.svg)](https://kiosksatellite.com/redirect/plugin/?repository=dimatx/kiosk-satellite-vehicle-card)

## Features

- **A calm tile.** A battery ring with the percentage inside and the vehicle name, nothing more. The ring shows the level: green from 50%, amber from 10%, red below.
- **Charging you can see.** While charging, the filled ring breathes, the stretch from the level to the charge limit breathes with it and a bright light grows through it, so no word is needed. The motion runs only while charging.
- **Sized to its space.** The ring sits beside the name from 5 columns, over it at 3-4, alone with its percentage at 2 and bare at 1. A card set to one grid row is a compact line, and the ring shrinks with the card.
- **Any car Home Assistant can see.** Tesla, other EVs, or a plain car: the card reads ordinary entities, so nothing is tied to one integration. It is not EV-only - pick just the entities your car has.
- **Controls in the popup.** Tap the tile for a compact popup: a summary line with the trip while you drive or the time left while charging, tiles for lock, frunk, trunk, flash and honk, a charging toggle, a climate row with a temperature stepper, and charge limit and current rows with a minus and plus stepper.
- **Charging details.** Charger power, charge rate, energy added, voltage and current, each in the entity's own unit, plus a read-only charge limit when a sensor instead of a `number` entity is picked.
- **Safe by default.** The tile is read-only: actions live in the popup. Every action in it asks for confirmation first (lock, charging, climate, frunk, trunk, flash, honk); only the minus and plus steppers act on a tap.
- **Matches your dashboard.** Every color, radius and font size comes from the dashboard's skin, light or dark. 
- **Light and quiet.** A files-only plugin: no Java, no background work, no card data. Templates read Home Assistant entities directly.

## Set up

1. Install with the button above, or add `https://github.com/dimatx/kiosk-satellite-vehicle-card` under **Settings > Plugin Manager > Add plugin**. Turn **Vehicle card** on.
2. In the dashboard editor, **Add card > Vehicle**.
3. Under the card's settings, type the vehicle name and pick the entities for the roles you want. Only **Battery level** is needed for the tile to show the car; leave any other role blank to hide its control or detail row.

## Card settings

All entity settings are picked explicitly, so you decide which car and which entities each card uses. Example entity IDs below are from Home Assistant's Tesla Fleet integration for a car named `Three`; your entity IDs depend on your integration and the vehicle's name in Home Assistant.

| Setting | Example (Tesla) | What it does |
| --- | --- | --- |
| **Vehicle name** | `Three` | Shown on the tile and in confirmation questions. Defaults to **Vehicle**. |
| **Battery level** | `sensor.three_battery_level` | Battery ring and percentage. The card is configured once this is set. Accepts a `sensor` or `number` in %. |
| **Range** | `sensor.three_battery_range` | Reserved: read in the card but not shown yet. |
| **Charging state** | `sensor.three_charging` | Runs the charging light on the ring and the popup's charging row. Understands the Tesla states `starting`, `charging`, `stopped`, `complete`, `disconnected` and `no_power`, plus `on`/`off` from switches and binary sensors. Other states show capitalized. |
| **Time to full charge** | `sensor.three_time_to_full_charge` | Shown as **1 h 20 min to 80%** while charging, using the charge limit below (**Full in 1 h 20 min** without one). A timestamp, or a number of hours; set the entity's unit to `min` or `s` for minutes or seconds. Ignored when not charging or when in the past. |
| **Trip or arrival** | `sensor.three_arrival_eta` | The popup summary while you are driving. Its text is shown as it is, so a sensor that says `Home 6:42 PM` works; a timestamp or a number of minutes (hours with a unit of `h`) becomes **Arrives in 14 min**. `unknown`, `unavailable`, `none`, `No ETA` and `N/A` mean no trip. |
| **Location** | `device_tracker.three` | Optional. With it, the trip only shows while the car is not `home`, so a trip sensor that keeps its last value stays quiet when parked. Without it, any trip with something to say is shown. A car that is charging is never driving. |
| **Charging switch** | `switch.three_charge` | Popup row with the skin's own toggle, after a confirmation. |
| **Charge limit** | `number.three_charge_limit` | A `number` entity gets a minus/plus stepper using its own min, max and step. A `sensor` shows as read-only text instead. |
| **Charge current limit** | `number.three_charge_current` | Same as charge limit, with its own step and unit (A). |
| **Charger power** | `sensor.three_charger_power` | Shown while charging, e.g. `11.5 kW`. |
| **Charge rate** | `sensor.three_charge_rate` | Shown while charging, e.g. `12 mph` (unit from the entity, default mph). |
| **Energy added** | `sensor.three_charge_energy_added` | Shown while charging, e.g. `28.7 kWh`. |
| **Charger voltage** | `sensor.three_charger_voltage` | Shown while charging, e.g. `240 V`. |
| **Charger current** | `sensor.three_charger_current` | Shown while charging, e.g. `32 A`. |
| **Lock** | `lock.three_lock` | Popup tile showing **Locked** or **Unlocked**; tap to flip it, after a confirmation. |
| **Climate** | `climate.three_climate` | Popup section with the skin's toggle for power, the inside temperature and a minus/plus stepper. Stops at the entity's own min and max; uses its target step. |
| **Frunk** | `cover.three_frunk` | Popup tile. A `cover` opens or closes depending on its state; a `button` only opens. |
| **Trunk** | `cover.three_trunk` | Same as frunk. |
| **Flash lights** | `button.three_flash_lights` | Popup tile that presses the button after asking. |
| **Honk horn** | `button.three_honk_horn` | Popup tile that presses the button after asking. |

The popup shows only what you set up: the control tiles, the **Charging** row (with the charger readings while charging), the **Climate** row, and the charge limit and current steppers. A tile with no entities picked yet shows **Pick a battery sensor in settings**, and its popup repeats the hint.

**Climate units:** the stepper adds or subtracts the climate entity's `target_temp_step` and sends `temperature` to `climate.set_temperature` in the entity's own units, as Home Assistant reports `min_temp`, `max_temp` and `temperature` (the Tesla integration reports Fahrenheit values). Display follows the entity's attributes; it does not convert between Celsius and Fahrenheit.

## Privacy

The card only reads entities from the Home Assistant your kiosk is connected to and calls Home Assistant services when you confirm an action. It sends nothing anywhere else, stores nothing and runs no code of its own. Not affiliated with Tesla or any car maker; the examples use entity names from Home Assistant integrations.

## Requirements

- Kiosk Satellite **2026.12.18** or newer.
- The car's entities in the Home Assistant the kiosk is connected to.

## Development

```sh
python tools/make_templates.py   # writes assets/cards/*.json; edit the script, not the JSON
python tools/make_icon.py        # writes assets/icon.png
KS_PLUGIN_SDK=<kiosk-satellite-plugins checkout> python <sdk>/tools/build.py . --android-platform 35 --version <x.y.z>
python tests/test_package.py && python tests/test_templates.py
node --test tests/test_appearance.js
```

This is a files-only plugin: `kiosk-satellite-plugin.json` has no `entryClass`, the package has no `plugin.jar` and no `src/`, and the only capability is `dashboard.card`. `tools/make_templates.py` is the source of truth for both templates; `tests/test_appearance.js` evaluates the expressions under Node with Home Assistant-like fixtures. Releases come only from the **Release** workflow on a `vX.Y.Z` tag.

## Notes for Kiosk Satellite

Behaviour of Kiosk Satellite 2026.12.19 that this card works around:

- **A row's or column's `gap` also goes before hidden children**, so optional blocks leave empty bands. `ungap` in `tools/make_templates.py` moves each gap onto a padded box that carries the child's `visible`, and keeps the first child of each gapped group always visible.
- **Hidden blocks still take layout when the host computes spacing**, so optional rows in the popup are hidden blocks rather than removed ones.
- **Actions use static service names.** Every tap and toggle names a fixed service (`lock.lock`, `switch.toggle`, `number.set_value`, ...); only the lock, frunk and trunk tiles switch between two versions by `visible`.
- **The template JSON limit is 64 KB.** The popup is generated with one-space indentation to fit; both files are checked against the limit in the tests.
- **Automatic entity detection was left out on purpose.** The card asks for an entity per role instead of guessing from device classes, so two cars on one Home Assistant, or several entities of the same kind, never collide.
