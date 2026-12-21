<div align="center">

<img src="assets/icon.png" width="96" alt="Vehicle card">

# Vehicle card for Kiosk Satellite

### Your car's battery and controls, always in view.

<p>
<a href="https://github.com/jxlarrea/kiosk-satellite"><img src="https://img.shields.io/badge/Kiosk%20Satellite-2026.12.18%2B-41BDF5.svg" alt="Kiosk Satellite 2026.12.18 or newer"></a>
<a href="https://github.com/dimatx/kiosk-satellite-vehicle-card/releases/latest"><img src="https://img.shields.io/github/v/release/dimatx/kiosk-satellite-vehicle-card?label=Release&color=e2702f" alt="The latest release"></a>
<a href="https://github.com/dimatx/kiosk-satellite-vehicle-card/blob/main/LICENSE"><img src="https://img.shields.io/badge/License-MIT-green.svg" alt="MIT license"></a>
</p>

A [Kiosk Satellite](https://github.com/jxlarrea/kiosk-satellite) card with a battery ring on the tile and a popup for the trip, charging and controls. It works with any car Home Assistant can see.

<p>
<a href="https://kiosksatellite.com/redirect/plugin/?repository=dimatx/kiosk-satellite-vehicle-card"><img src="https://kiosksatellite.com/img/badges/plugin-add.svg" alt="Install in Kiosk Satellite"></a>
</p>

<p>
<a href="https://github.com/dimatx/kiosk-satellite-vehicle-card#get-started">Get started</a> &middot;
<a href="https://github.com/dimatx/kiosk-satellite-vehicle-card#what-it-shows">What it shows</a> &middot;
<a href="https://github.com/dimatx/kiosk-satellite-vehicle-card#settings">Settings</a> &middot;
<a href="https://github.com/dimatx/kiosk-satellite-vehicle-card/blob/main/CHANGELOG.md">Changelog</a> &middot;
<a href="https://github.com/dimatx/kiosk-satellite-vehicle-card#contributing">Contributing</a>
</p>

<p>
<img src="docs/vehicle-readme-hero.png" width="800" alt="Vehicle cards with battery rings beside the popup with controls, charging and climate">
</p>

</div>

## Features

- **Know the charge at a glance.** The ring turns green, amber or red with the battery level.
- **See charging at a glance.** A lightning bolt sits on the ring while the car charges.
- **Control from the kiosk.** Lock, climate, charging and steppers sit in one popup, and every action asks you to confirm except the steppers.
- **Set up only what your car has.** A blank role hides its control.

Also built in:

- 🚗 **Trip summary.** While driving, the popup shows the trip or arrival time.
- ⏱️ **Time to charge.** Reads **1 h 20 min to 80%** against your charge limit.
- 🔌 **Charging detail.** Power, rate, energy added, voltage and current on one line.
- 📐 **Scales with the card.** From a compact line down to a bare ring.

<details>
<summary><b>Every feature in detail</b></summary>

- **Battery ring.** The tile shows the ring, its percentage and the vehicle name, colored by level.
- **Light on slow kiosks.** Nothing on the card loops, so it draws no frames while it sits still, charging or not.
- **Summary line.** The trip while driving, otherwise a notable status such as **Charge complete** or **No power** with the time left.
- **Control tiles.** Lock, frunk, trunk, flash and honk. Open frunk and trunk tiles turn amber.
- **Charging toggle** with a live line of power, rate, energy added, voltage and current.
- **Climate row.** A toggle, the inside temperature and a minus and plus stepper for the target.
- **Charge limit and current steppers** that follow the entity's own step and limits.
- **Safe actions.** Every action asks for confirmation except the steppers.
- **Two cars never collide.** Each entity is picked explicitly.
- **Adaptive sizing.** The ring scales with the card, from five or more columns down to one.

</details>

## Get started

You need Kiosk Satellite 2026.12.18 or newer and a car whose entities are in Home Assistant.

1. **Install.** Select the install badge above, or add `https://github.com/dimatx/kiosk-satellite-vehicle-card` under **Settings → Plugin Manager → Add plugin**.
2. **Turn it on.** Enable **Vehicle card** on each kiosk.
3. **Add the card.** In the dashboard editor, choose **Add card → Vehicle**, enter the **Vehicle name** and pick the **Battery level** entity. The tile needs nothing else.
4. **Add the controls.** Pick entities for the roles your car has: charging, charge limit, lock, climate and so on. A blank role hides its control.

Examples use a car named `Car`; your entity IDs will differ.

## What it shows

The tile is the ring, its percentage and the vehicle name.

| Ring | Meaning |
| --- | --- |
| Green | 50% or more |
| Amber | 10% to 49% |
| Red | Under 10% |
| Lightning bolt on the ring | Charging. |

Tap the tile for the popup:

| Part | What it does |
| --- | --- |
| **Summary** | The trip while driving, otherwise a notable status such as **Charge complete** or **No power** with the time left, such as **1 h 20 min to 80%**. |
| **Control tiles** | Lock, frunk, trunk, flash and honk. Open frunk and trunk tiles turn amber. |
| **Charging** | A toggle. While charging, a line shows power, rate, energy added, voltage and current. |
| **Climate** | A toggle, the inside temperature and a minus and plus stepper for the target. |
| **Charge limit and current** | Minus and plus steppers that follow the entity's own step and limits. |

The popup shows only what you set up. Every action asks for confirmation except the steppers.

## Layout

| Card size | Shows |
| --- | --- |
| 5 to 12 columns | The ring beside the name; two rows tall makes both larger. One row is a compact line. |
| 3 to 4 columns | The ring over the name. |
| 2 columns | The ring and its percentage. |
| 1 column | A bare ring. |

The ring scales with the card. Use **Size** in the editor to adjust.

## Settings

<details>
<summary><b>All settings</b></summary>

| Setting | Example | What it does |
| --- | --- | --- |
| **Vehicle name** | `Car` | Shown on the tile and in confirmations. Defaults to **Vehicle**. |
| **Battery level** | `sensor.car_battery_level` | The ring and percentage. A `sensor` or `number` in %. |
| **Range** | `sensor.car_battery_range` | Reserved. |
| **Charging state** | `sensor.car_charging` | Shows the lightning bolt. Understands `starting`, `charging`, `stopped`, `complete`, `disconnected` and `no_power`, plus `on` and `off`. |
| **Time to full charge** | `sensor.car_time_to_full_charge` | A timestamp, or hours (minutes or seconds by unit). Reads **1 h 20 min to 80%** with a charge limit, otherwise **Full in 1 h 20 min**. Hidden when not charging. |
| **Trip or arrival** | `sensor.car_arrival_eta` | The summary while driving. Text shows as is, such as `Home 6:42 PM`; a timestamp or minutes becomes **Arrives in 14 min**. `unknown`, `unavailable`, `none`, `No ETA` and `N/A` mean no trip. |
| **Location** | `device_tracker.car` | Optional. The trip shows only while the car is not `home`. A charging car is never driving. |
| **Charging switch** | `switch.car_charge` | The popup's charging toggle. |
| **Charge limit** | `number.car_charge_limit` | A `number` gets a stepper with its own min, max and step. A `sensor` is read-only text. |
| **Charge current limit** | `number.car_charge_current` | Same, in A. |
| **Charger power**, **Charge rate**, **Energy added**, **Charger voltage**, **Charger current** | `sensor.car_charger_power` … | The line under the charging toggle, such as `11.5 kW · 12 mph · 28.7 kWh`. |
| **Lock** | `lock.car_lock` | The lock tile. |
| **Climate** | `climate.car_climate` | The climate row. The stepper uses the entity's `target_temp_step` and units; it does not convert °C and °F. |
| **Frunk**, **Trunk** | `cover.car_frunk` | A `cover` opens and closes; a `button` only opens. |
| **Flash lights**, **Honk horn** | `button.car_flash_lights` | Presses the button. |

</details>

## Where data goes

Your kiosk's Home Assistant connection reads the entities you pick and, after you confirm, calls services. Nothing is sent or stored anywhere else.

## Contributing

- **Test:** set `KS_PLUGIN_SDK` to the [plugin SDK](https://github.com/jxlarrea/kiosk-satellite-plugins) checkout, then run `python tests/test_package.py`, `python tests/test_templates.py` and `node --test tests/test_appearance.js`.
- **Build:** edit `tools/make_templates.py`, not the JSON it writes, and run it. Then `python tools/build.py <path-to-this-repo>` from the SDK.
- **Release:** publish a `vX.Y.Z` release and the **Release** workflow attaches the assets. Never upload them by hand.
- **More:** [changelog](CHANGELOG.md), [handoff notes](docs/HANDOFF.md) and [Issues](https://github.com/dimatx/kiosk-satellite-vehicle-card/issues).

## More Kiosk Satellite plugins

- [Navigation bar](https://github.com/dimatx/kiosk-satellite-navbar) — navigation for pages, menus and camera views
- [Action bar](https://github.com/dimatx/kiosk-satellite-action-bar) — controls for lights, shades, locks and more
- [Live notifications](https://github.com/dimatx/kiosk-satellite-live-notifications) — rotating entity updates on dashboards and screensavers
- [Uptime card](https://github.com/dimatx/kiosk-satellite-uptime-card) — monitor status at a glance
- [Door card](https://github.com/dimatx/kiosk-satellite-door-card) — door and lock status at a glance
- [Leak card](https://github.com/dimatx/ks-leak-card) — leak and battery status at a glance
- [Battery card](https://github.com/dimatx/kiosk-satellite-battery-card) — low and critical batteries at a glance
- [Days until card](https://github.com/dimatx/ks-days-until-card) — countdown to your next event

## License

MIT. See [LICENSE](LICENSE).