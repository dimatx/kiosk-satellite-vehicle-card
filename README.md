# Vehicle card for Kiosk Satellite

<p align="center">
  <img src="docs/vehicle-readme-hero.png" width="800" alt="Vehicle cards: a Tesla charging at 71% in green, a Honda at 75% and a van at 22% in amber, beside the popup with the lock, frunk, trunk, flash and honk tiles, a charging toggle, a climate row and charge limit and current steppers.">
</p>

Your Home Assistant car at a glance: a calm battery ring on the tile, and a compact popup with the trip, charging and the controls you use on the wall. Works with any car Home Assistant can see. **Requires Kiosk Satellite 2026.12.18 or newer.**

## Install

[![Install in Kiosk Satellite](https://kiosksatellite.com/img/badges/plugin-add.svg)](https://kiosksatellite.com/redirect/plugin/?repository=dimatx/kiosk-satellite-vehicle-card)

Or add `https://github.com/dimatx/kiosk-satellite-vehicle-card` under **Settings → Plugin Manager → Add plugin**. Enable **Vehicle card** on each kiosk.

## Set up

1. In the dashboard editor, choose **Add card → Vehicle**.
2. Type the **Vehicle name** and pick the **Battery level** entity. That is all the tile needs.
3. Pick the entities for the roles your car has: charging, the charge limit, lock, climate and so on. A role left blank hides its control.

Every entity is picked explicitly, so two cars on one Home Assistant never collide. The examples below are from Home Assistant's Tesla Fleet integration for a car named `Tesla`; your entity IDs depend on your integration.

## What it shows

The tile is the ring with its percentage inside, and the vehicle name. Nothing else: the ring says the rest.

| Ring | Meaning |
| --- | --- |
| Green | 50% or more |
| Amber | 10% to 49% |
| Red | Under 10% |
| Breathing, with a light growing through the stretch still to charge | Charging. The motion runs only while charging, so an idle card draws no frames. |

Tap the tile for the popup:

| Part | What it does |
| --- | --- |
| **Summary** | The trip while you are driving, otherwise a notable status such as **Charge complete** or **No power** and the time left, such as **1 h 20 min to 80%**. |
| **Control tiles** | Lock, frunk, trunk, flash and honk. The lock tile shows **Locked** or **Unlocked**; open frunk and trunk tiles turn amber. |
| **Charging** | The skin's toggle. While charging, a line under it shows power, rate, energy added, voltage and current, each in the entity's own unit. |
| **Climate** | The skin's toggle, the inside temperature and a minus and plus stepper for the target. |
| **Charge limit and current** | Rows with the same minus and plus stepper, one step of the entity per tap, stopping at its own limits. |

The popup shows only what you set up. Every action asks for confirmation first (lock, charging, climate power, frunk, trunk, flash, honk); only the steppers act on a tap.

## Settings

| Setting | Example (Tesla) | What it does |
| --- | --- | --- |
| **Vehicle name** | `Tesla` | Shown on the tile and in confirmation questions. Defaults to **Vehicle**. |
| **Battery level** | `sensor.tesla_battery_level` | The ring and its percentage. The card is set up once this is picked. A `sensor` or `number` in %. |
| **Range** | `sensor.tesla_battery_range` | Kept so cards that set it keep working; not shown yet. |
| **Charging state** | `sensor.tesla_charging` | Runs the charging animation. Understands `starting`, `charging`, `stopped`, `complete`, `disconnected` and `no_power`, plus `on` and `off` from switches and binary sensors. |
| **Time to full charge** | `sensor.tesla_time_to_full_charge` | A timestamp, or a number of hours (minutes or seconds by the entity's unit). Reads **1 h 20 min to 80%** with a charge limit, otherwise **Full in 1 h 20 min**. Ignored when not charging or in the past. |
| **Trip or arrival** | `sensor.tesla_arrival_eta` | The popup summary while you are driving. Its text is shown as it is, such as `Home 6:42 PM`; a timestamp or a number of minutes (hours with a unit of `h`) becomes **Arrives in 14 min**. `unknown`, `unavailable`, `none`, `No ETA` and `N/A` mean no trip. |
| **Location** | `device_tracker.tesla` | Optional. The trip only shows while the car is not `home`, so a sensor that keeps its last value stays quiet when parked. A charging car is never driving. |
| **Charging switch** | `switch.tesla_charge` | The popup's charging toggle. |
| **Charge limit** | `number.tesla_charge_limit` | A `number` gets the stepper, using its own min, max and step. A `sensor` shows as read-only text. |
| **Charge current limit** | `number.tesla_charge_current` | Same, with its own step and unit (A). |
| **Charger power**, **Charge rate**, **Energy added**, **Charger voltage**, **Charger current** | `sensor.tesla_charger_power` … | The charging line under the toggle, such as `11.5 kW · 12 mph · 28.7 kWh`. |
| **Lock** | `lock.tesla_lock` | The lock tile. |
| **Climate** | `climate.tesla_climate` | The climate row. The stepper adds or subtracts the entity's `target_temp_step` in its own units; it does not convert between Celsius and Fahrenheit (the Tesla integration reports Fahrenheit). |
| **Frunk**, **Trunk** | `cover.tesla_frunk` | A `cover` opens or closes by its state; a `button` only opens. |
| **Flash lights**, **Honk horn** | `button.tesla_flash_lights` | Presses the button, after asking. |

## Layout

| Card size | Shows |
| --- | --- |
| 5 to 12 columns | The ring beside the name. Two rows tall gives a bigger ring and name. |
| 5 to 12 columns, one row | A compact line: a small ring and the name. |
| 3 to 4 columns | The ring over the name. |
| 2 columns | The ring and its percentage. |
| 1 column | A bare ring. |

The ring shrinks with the card so it never overflows. Use **Size** in the editor to adjust.

## Privacy

Uses your kiosk's Home Assistant connection to read entities and, when you confirm an action, to call Home Assistant services. Sends no data elsewhere and stores nothing. Not affiliated with Tesla or any car maker.

## Development

- Edit `tools/make_templates.py`, not the JSON it writes, then run `python tools/make_templates.py`.
- Build a ZIP: `python tools/build.py <path-to-this-repo>` from the [plugin SDK](https://github.com/jxlarrea/kiosk-satellite-plugins).
- Test: set `KS_PLUGIN_SDK` to the SDK checkout, then `python tests/test_package.py`, `python tests/test_templates.py` and `node --test tests/test_appearance.js`.
- Release: publish a stable `vX.Y.Z` release; the **Release** workflow attaches the manifest, ZIP and checksum.
- Bugs and help: [Issues](https://github.com/dimatx/kiosk-satellite-vehicle-card/issues). See the [changelog](CHANGELOG.md) and the [handoff notes](docs/HANDOFF.md).

## More Kiosk Satellite plugins

- [Navigation bar](https://github.com/dimatx/kiosk-satellite-navbar) — navigation for pages, menus and camera views
- [Action bar](https://github.com/dimatx/kiosk-satellite-action-bar) — controls for lights, shades, locks and more
- [Live notifications](https://github.com/dimatx/kiosk-satellite-live-notifications) — rotating entity updates on dashboards and screensavers
- [Battery card](https://github.com/dimatx/kiosk-satellite-battery-card) — low and critical batteries at a glance
- [Uptime card](https://github.com/dimatx/kiosk-satellite-uptime-card) — monitor status at a glance
- [Door card](https://github.com/dimatx/kiosk-satellite-door-card) — door and lock status at a glance
- [Leak card](https://github.com/dimatx/ks-leak-card) — leak and battery status at a glance

## License

MIT. See [LICENSE](LICENSE).
