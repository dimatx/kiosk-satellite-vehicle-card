# Vehicle card for Kiosk Satellite

<p align="center">
  <img src="docs/vehicle-readme-hero.png" width="800" alt="Vehicle cards: a Tesla charging at 71% in green, a Honda at 75% and a van at 22% in amber, beside the popup with the lock, frunk, trunk, flash and honk tiles, a charging toggle, a climate row and charge limit and current steppers.">
</p>

Your Home Assistant car at a glance: a battery ring on the tile, and a popup with the trip, charging and controls. Works with any car Home Assistant can see. **Requires Kiosk Satellite 2026.12.18 or newer.**

## Install

[![Install in Kiosk Satellite](https://kiosksatellite.com/img/badges/plugin-add.svg)](https://kiosksatellite.com/redirect/plugin/?repository=dimatx/kiosk-satellite-vehicle-card)

Or add `https://github.com/dimatx/kiosk-satellite-vehicle-card` under **Settings → Plugin Manager → Add plugin**. Enable **Vehicle card** on each kiosk.

## Set up

1. In the dashboard editor, choose **Add card → Vehicle**.
2. Enter the **Vehicle name** and pick the **Battery level** entity. That is all the tile needs.
3. Pick entities for the roles your car has: charging, charge limit, lock, climate and so on. A blank role hides its control.

Each entity is picked explicitly, so two cars never collide. Examples use Home Assistant's Tesla Fleet integration for a car named `Tesla`; your entity IDs will differ.

## What it shows

The tile is the ring, its percentage and the vehicle name.

| Ring | Meaning |
| --- | --- |
| Green | 50% or more |
| Amber | 10% to 49% |
| Red | Under 10% |
| Animated | Charging. Idle cards draw no frames. |

Tap the tile for the popup:

| Part | What it does |
| --- | --- |
| **Summary** | The trip while driving, otherwise a notable status such as **Charge complete** or **No power** with the time left, such as **1 h 20 min to 80%**. |
| **Control tiles** | Lock, frunk, trunk, flash and honk. Open frunk and trunk tiles turn amber. |
| **Charging** | A toggle. While charging, a line shows power, rate, energy added, voltage and current. |
| **Climate** | A toggle, the inside temperature and a minus and plus stepper for the target. |
| **Charge limit and current** | Minus and plus steppers that follow the entity's own step and limits. |

The popup shows only what you set up. Every action asks for confirmation except the steppers.

## Settings

| Setting | Example (Tesla) | What it does |
| --- | --- | --- |
| **Vehicle name** | `Tesla` | Shown on the tile and in confirmations. Defaults to **Vehicle**. |
| **Battery level** | `sensor.tesla_battery_level` | The ring and percentage. A `sensor` or `number` in %. |
| **Range** | `sensor.tesla_battery_range` | Reserved; not shown yet. |
| **Charging state** | `sensor.tesla_charging` | Drives the charging animation. Understands `starting`, `charging`, `stopped`, `complete`, `disconnected` and `no_power`, plus `on` and `off`. |
| **Time to full charge** | `sensor.tesla_time_to_full_charge` | A timestamp, or hours (minutes or seconds by unit). Reads **1 h 20 min to 80%** with a charge limit, otherwise **Full in 1 h 20 min**. Hidden when not charging. |
| **Trip or arrival** | `sensor.tesla_arrival_eta` | The summary while driving. Text shows as is, such as `Home 6:42 PM`; a timestamp or minutes becomes **Arrives in 14 min**. `unknown`, `unavailable`, `none`, `No ETA` and `N/A` mean no trip. |
| **Location** | `device_tracker.tesla` | Optional. The trip shows only while the car is not `home`. A charging car is never driving. |
| **Charging switch** | `switch.tesla_charge` | The popup's charging toggle. |
| **Charge limit** | `number.tesla_charge_limit` | A `number` gets a stepper with its own min, max and step. A `sensor` is read-only text. |
| **Charge current limit** | `number.tesla_charge_current` | Same, in A. |
| **Charger power**, **Charge rate**, **Energy added**, **Charger voltage**, **Charger current** | `sensor.tesla_charger_power` … | The line under the charging toggle, such as `11.5 kW · 12 mph · 28.7 kWh`. |
| **Lock** | `lock.tesla_lock` | The lock tile. |
| **Climate** | `climate.tesla_climate` | The climate row. The stepper uses the entity's `target_temp_step` and units; it does not convert °C and °F. |
| **Frunk**, **Trunk** | `cover.tesla_frunk` | A `cover` opens and closes; a `button` only opens. |
| **Flash lights**, **Honk horn** | `button.tesla_flash_lights` | Presses the button. |

## Layout

| Card size | Shows |
| --- | --- |
| 5 to 12 columns | The ring beside the name; two rows tall makes both larger. One row is a compact line. |
| 3 to 4 columns | The ring over the name. |
| 2 columns | The ring and its percentage. |
| 1 column | A bare ring. |

The ring scales with the card. Use **Size** in the editor to adjust.

## Privacy

Uses your kiosk's Home Assistant connection to read entities and, after you confirm, call services. Sends and stores nothing elsewhere. Not affiliated with Tesla or any car maker.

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
