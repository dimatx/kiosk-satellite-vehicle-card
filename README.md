# Vehicle card for Kiosk Satellite

Your Home Assistant car on a Kiosk Satellite dashboard. See battery, charging and range at a glance, then tap for charging details and the controls you use on the wall.

[![Install in Kiosk Satellite](https://kiosksatellite.com/img/badges/plugin-add.svg)](https://kiosksatellite.com/redirect/plugin/?repository=dimatx/kiosk-satellite-vehicle-card)

## Features

- **At-a-glance tile.** A battery ring that turns red at 10% and amber at 20%, the charging state, and the time to full while charging (or the remaining range when not). The ring turns green while charging.
- **Any car Home Assistant can see.** Tesla, other EVs, or a plain car: the card reads ordinary entities, so nothing is tied to one integration. It is not EV-only - pick just the entities your car has.
- **Controls in the popup.** Tap the tile for a popup with the battery summary, charging details, and the controls you enabled: start/stop charging, charge limit and current sliders, climate power and temperature steps, lock/unlock, frunk and trunk, flash lights and honk.
- **Charging details.** Charger power, charge rate, energy added, voltage and current, each in the entity's own unit, plus a read-only charge limit when a sensor instead of a `number` entity is picked.
- **Safe by default.** The tile is read-only: actions live in the popup. Unlocking, locking, flashing the lights and honking ask for confirmation first.
- **Matches your dashboard.** Every color, radius and font size comes from the dashboard's skin, light or dark. At 1-2 columns wide the tile stacks the ring over the vehicle name.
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
| **Range** | `sensor.three_battery_range` | Second line when not charging. Uses the entity's unit (mi or km). |
| **Charging state** | `sensor.three_charging` | States the tile and turns the ring green. Understands the Tesla states `starting`, `charging`, `stopped`, `complete`, `disconnected` and `no_power`, plus `on`/`off` from switches and binary sensors. Other states show capitalized. |
| **Time to full charge** | `sensor.three_time_to_full_charge` | Shown as **Full in 1 h 20 min** while charging. Ignored when not charging or when in the past. |
| **Charging switch** | `switch.three_charge` | Popup row with a **Start charging** / **Stop charging** button matching the switch state. |
| **Charge limit** | `number.three_charge_limit` | A `number` entity gets a slider using its own min, max and step. A `sensor` shows as a detail row instead. |
| **Charge current limit** | `number.three_charge_current` | Same as charge limit, with its own limits and unit (A). |
| **Charger power** | `sensor.three_charger_power` | Charging details row, e.g. `11.5 kW`. |
| **Charge rate** | `sensor.three_charge_rate` | Charging details row, e.g. `12 mph` (unit from the entity, default mph). |
| **Energy added** | `sensor.three_charge_energy_added` | Charging details row, e.g. `28.7 kWh`. |
| **Charger voltage** | `sensor.three_charger_voltage` | Charging details row, e.g. `240 V`. |
| **Charger current** | `sensor.three_charger_current` | Charging details row, e.g. `32 A`. |
| **Lock** | `lock.three_lock` | Popup row showing **Unlock** while locked and **Lock** while unlocked, with the current state as a hint. Asks before acting. |
| **Climate** | `climate.three_climate` | Popup section with on/off, the inside temperature and a minus/plus stepper. Stops at the entity's own min and max; uses its target step. |
| **Frunk** | `cover.three_frunk` | A `cover` gets Open or Close depending on its state. A `button` gets Open only. |
| **Trunk** | `cover.three_trunk` | Same as frunk. |
| **Flash lights** | `button.three_flash_lights` | Popup row that presses the button after asking. |
| **Honk horn** | `button.three_honk_horn` | Popup row that presses the button after asking. |

The popup only shows sections that have something to show: **Charge** (switch or sliders), **Charging details**, **Climate**, and **Controls**. A tile with no entities picked yet shows **Pick a battery sensor in settings**, and its popup repeats the hint.

**Climate units:** the stepper adds or subtracts the climate entity's `target_temp_step` and sends `temperature` to `climate.set_temperature` in the entity's own units, as Home Assistant reports `min_temp`, `max_temp` and `temperature` (the Tesla integration reports Fahrenheit values). Display follows the entity's attributes; it does not convert between Celsius and Fahrenheit.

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
- **Actions use static service names.** Every tap and slider names a fixed service (`lock.lock`, `number.set_value`, ...) and only its `visible` expression switches between two versions of a control, avoiding expression-valued `perform_action`.
- **The template JSON limit is 64 KB.** The popup is generated with one-space indentation to fit; both files are checked against the limit in the tests.
- **Automatic entity detection was left out on purpose.** The card asks for an entity per role instead of guessing from device classes, so two cars on one Home Assistant, or several entities of the same kind, never collide.
