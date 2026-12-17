# Changelog

## 0.1.0

First release.

- Vehicle card for Kiosk Satellite 2026.12.18 or newer: a read-only tile with a battery ring, charging state, time to full while charging, and range when not.
- Tap the tile for the details popup: battery summary, charging switch, charge limit and charge current sliders (or read-only detail rows for sensors), charger readings, climate power and temperature stepper, lock, frunk, trunk, flash lights and honk.
- Pick an entity per role in the card settings. Works with Home Assistant's Tesla integration and any other car that exposes ordinary entities; every role except battery level is optional.
- Confirmations before unlocking, locking, flashing the lights or honking.
- Files-only plugin: no Java, no background work, no published card data; templates read Home Assistant entities directly and follow the dashboard skin.
