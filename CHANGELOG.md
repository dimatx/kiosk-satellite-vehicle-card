# Changelog

## 0.2.5

- Charging is a lightning-bolt badge on the ring instead of a breathing ring. The looping animation made Kiosk Satellite redraw the whole screen about 30 times a second for as long as the car charged; on a ThinkSmart that took Home from under a second to about 5 seconds to open and made every tap lag. The card now draws nothing while it sits still.

## 0.2.4

- While charging, only the filled ring breathes. The light that grew from the current level toward the charge limit is gone: it read as a blink to a target rather than as charging.

## 0.2.3

- README rewritten for clarity.

## 0.2.2

- Redrawn plugin icon. Shorter README and card descriptions.

## 0.2.1

- The README follows the other Kiosk Satellite cards: a hero image, a short intro, install and set-up steps, and tables for what it shows, the settings and the layout. Examples and test data use generic car names.
- The popup's control tiles fit their labels, so "Unlocked" is no longer cut off.

## 0.2.0

A redesign: a quieter tile, a denser popup, charging you can see, and a line for the trip.

**Tile**
- The tile is the ring with the percentage inside it and the vehicle name, and nothing else. It sizes to its space: the ring sits beside the name from 5 columns, over the name at 3-4, alone with its percentage at 2 and bare at 1, and a card set to one grid row is a compact line. The ring shrinks with the card so it never overflows.
- The ring shows the level: green from 50%, amber from 10%, red below. These are Home Assistant color names, so they follow the dashboard. This fixes 0.1.2, which used `skin.amber` and `skin.teal`, tokens that do not exist.
- While charging, the filled ring breathes, the stretch from the level to the charge limit breathes with it and a bright light grows through it, instead of a word. The motion runs only while charging, so an idle card draws no frames.

**Popup**
- A compact popup built from the skin's own controls: a one-line summary, a row of tiles for lock, frunk, trunk, flash and honk (each shows its state), **Charging** and **Climate** as single rows with the skin's toggle, and charge limit and charge current as rows with the same minus and plus stepper as the climate target (one entity step per tap, stopping at its min and max).
- Live charger readings (power, rate, energy, voltage, current) are one muted line under **Charging**, shown only while charging.
- Every action that does something asks for confirmation: lock, charging, climate power, frunk, trunk, flash and honk. Only the steppers act on a tap.

**New settings**
- **Trip or arrival** and **Location**: while the car is driving the popup summary is the trip, as the sensor's own text or as an "Arrives in" countdown from a timestamp or minutes. With a location picked it only shows while the car is not home, and a charging car is never driving.
- While charging the time left reads "1 h 20 min to 80%" when a charge limit is picked. **Time to full charge** can be a timestamp or a number of hours (minutes or seconds by the entity's unit).

**Changes**
- The tile no longer shows the status, the time left or the range, and an idle car says nothing about charging. The popup summary shows a notable status (such as "Charge complete" or "No power") and the time left. The **Range** setting is kept but is not shown anywhere yet.
- Charging and climate power use `switch.toggle` and `climate.toggle`.

## 0.1.2

- Replace hard-coded TEAL/RED/AMBER/GREEN colors with skin tokens (skin.primary, skin.amber, skin.teal, skin.muted) for themable design
- Update ring color logic to use skin tokens with graduated ranges (low=amber, mid=teal, high=muted)
- Replace climate card color from TEAL to skin.primary
- Update action row default color from TEAL to skin.primary
- Test expectations updated to match skin token names

## 0.1.1

- Ring size increased from `size.disc * 1.6` to `size.disc * 2` for better label clearance; `ring_text_size` reduced from `size.name * 1.05` to `size.name * 0.86`.
- Test expectations updated: `ring_size` = 80dp, `ring_text_size` ≈ 13.76dp.
