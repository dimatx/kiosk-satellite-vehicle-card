"""Writes the card templates, assets/cards/vehicle.json and vehicle-details.json.

The JSON files are generated: edit this script, run `python tools/make_templates.py` and commit
both. The face and the popup share the entity lets, the battery ring and the wording of the
charging state, and tests/test_templates.py checks the files match this script's output.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

# The vehicle card has no Java code and no published lists: its templates read plain Home
# Assistant entities, so there is nothing to load and nothing to wait for.
def duration(minutes):
    """Minutes as '45 min', '2 h' or '1 h 20 min'."""
    return (f"(floor({minutes} / 60) > 0 ? str(floor({minutes} / 60)) + ' h'"
            f" + ({minutes} % 60 > 0 ? ' ' + str({minutes} % 60) + ' min' : '') : str({minutes}) + ' min')")


COMMON_LETS = {
    "battery_id": "=config.battery_level ?? ''",
    "range_id": "=config.battery_range ?? ''",
    "charging_id": "=config.charging ?? ''",
    "eta_id": "=config.time_to_full ?? ''",
    "trip_id": "=config.trip ?? ''",
    "location_id": "=config.location ?? ''",
    "limit_id": "=config.charge_limit ?? ''",
    "configured": "=battery_id != ''",
    "pct": "=battery_id == '' ? null : num(state(battery_id))",
    "battery_text": "=pct == null ? '--' : str(round(pct)) + '%'",
    "ring_value": "=pct == null ? 0 : clamp(pct / 100, 0, 1)",
    "charging_state": "=charging_id == '' ? '' : str(state(charging_id) ?? '')",
    "charging": "=contains(['charging', 'starting', 'on'], charging_state)",
    "status_text": (
        "=charging_state == 'starting' ? 'Starting to charge'"
        " : charging_state == 'charging' || charging_state == 'on' ? ''"
        " : charging_state == 'stopped' ? 'Charge stopped'"
        " : charging_state == 'complete' ? 'Charge complete'"
        " : charging_state == 'no_power' ? 'No power'"
        " : contains(['', 'unknown', 'unavailable', 'disconnected', 'off'], charging_state) ? ''"
        " : upper(slice(charging_state, 0, 1)) + slice(charging_state, 1)"
    ),
    "status_color": "=charging ? 'green' : charging_state == 'complete' ? skin.text : skin.muted",
    # The level colors the ring: 50% and up is green, 10-49% amber, under 10% red.
    "ring_color": "=pct == null ? skin.muted : pct >= 50 ? 'green' : pct >= 10 ? 'amber' : 'red'",
    "range_value": "=range_id == '' ? null : num(state(range_id))",
    "range_unit": "=range_id == '' ? '' : (attr(range_id, 'unit_of_measurement') ?? '')",
    "range_text": "=range_value == null ? '' : str(round(range_value)) + (range_unit == '' ? '' : ' ' + range_unit)",
    # Time left to charge: a timestamp, or a number of hours (minutes or seconds by its unit).
    "limit_pct": "=limit_id == '' ? null : num(state(limit_id))",
    "charge_target": "=pct == null ? 0 : limit_pct == null ? 100 : clamp(limit_pct, pct, 100)",
    "ring_sweep": "=pct == null ? 0 : 360 * (charge_target - pct) / 100",
    "eta_raw": "=eta_id == '' ? null : state(eta_id)",
    "eta_number": "=eta_raw == null ? null : num(eta_raw)",
    "eta_unit": "=eta_id == '' ? '' : lower(str(attr(eta_id, 'unit_of_measurement') ?? ''))",
    "eta_minutes": "=charging && eta_raw != null && !contains(['', 'unknown', 'unavailable'], str(eta_raw))"
                   " ? (eta_number != null ? round(eta_number * (eta_unit == 'min' ? 1 : eta_unit == 's' ? 1 / 60 : 60))"
                   " : minutes_until(eta_raw)) : null",
    "eta_text": "=eta_minutes == null || eta_minutes <= 0 ? '' : " + duration("eta_minutes"),
    # The charge limit is where charging stops, so say "to 80%" when it is known.
    "detail_text": "=!configured ? '' : charging && eta_text != ''"
                   " ? (limit_pct != null ? eta_text + ' to\u00a0' + str(round(limit_pct)) + '%' : 'Full in ' + eta_text)"
                   " : ''",
    # A trip: the sensor's own text as it is, or a time or minutes of arrival as a countdown.
    "trip_raw": "=trip_id == '' ? '' : str(state(trip_id) ?? '')",
    "trip_kind": "=contains(['', 'unknown', 'unavailable', 'none', 'no eta', 'n/a'], lower(trip_raw)) ? ''"
                 " : slice(trip_raw, 4, 5) == '-' && slice(trip_raw, 10, 11) == 'T' ? 'time'"
                 " : num(trip_raw) != null ? 'minutes' : 'text'",
    "trip_minutes": "=trip_kind == 'time' ? minutes_until(trip_raw) : trip_kind == 'minutes'"
                    " ? round(num(trip_raw) * (lower(str(attr(trip_id, 'unit_of_measurement') ?? '')) == 'h' ? 60 : 1))"
                    " : null",
    "trip_text": "=trip_kind == 'text' ? trip_raw : trip_minutes == null || trip_minutes <= 0 ? ''"
                 " : 'Arrives in ' + " + duration("trip_minutes"),
    "at_home": "=location_id != '' && str(state(location_id) ?? '') == 'home'",
    # Driving wins the line: a trip with something to say, away from home, and not plugged in.
    "driving": "=trip_text != '' && !at_home && !charging",
    # The tile and the small cards carry only the name and the percentage; the rest is in the popup.
    "hint_text": "=configured ? '' : 'Pick a battery sensor in settings'",
    "title_text": "=(config.vehicle_name ?? '') != '' ? config.vehicle_name : 'Vehicle'",
    # The popup's line: the trip while driving, else a notable status and the time left to the limit.
    "summary_line": "=driving ? trip_text : join(filter([status_text, detail_text], p => p != ''), ' \u00b7 ')",
}

RING_LETS = {
    "ring_size": "=size.disc * 2.2",
    "ring_text_size": "=max(ring_size * (inline ? 0.3 : columns >= 5 ? 0.27 : 0.19), 9)",
    "ring_width": "=ring_size >= 56 ? 5 : 4",
    "micro": "=false",
    "inline": "=false",
}


def ready(id_var, allow_unknown=False):
    """An entity is usable once it has a state; button entities stay `unknown` until pressed."""
    text = (f"{id_var} != '' && state({id_var}) != null && state({id_var}) != ''"
            f" && state({id_var}) != 'unavailable'")
    if not allow_unknown:
        text += f" && state({id_var}) != 'unknown'"
    return "=" + text


def role_lets():
    """Lets for the popup's controls and details. Each role reads the entity its setting names."""
    return {
        # Charging switch
        "charge_switch_id": "=config.charge_switch ?? ''",
        "charge_switch_ready": ready("charge_switch_id"),
        "charge_on": "=charge_switch_id != '' && state(charge_switch_id) == 'on'",
        # Charge limit: a number entity is settable; a sensor only shows its value.
        "charge_limit_id": "=config.charge_limit ?? ''",
        "charge_limit_ready": ready("charge_limit_id"),
        "charge_limit_numeric": "=charge_limit_id == '' ? null : num(state(charge_limit_id))",
        "charge_limit_value": "=charge_limit_numeric ?? (num(attr(charge_limit_id, 'min')) ?? 80)",
        "charge_limit_min": "=num(attr(charge_limit_id, 'min')) ?? 50",
        "charge_limit_max": "=num(attr(charge_limit_id, 'max')) ?? 100",
        "charge_limit_step": "=num(attr(charge_limit_id, 'step')) ?? 1",
        "charge_limit_unit": "=attr(charge_limit_id, 'unit_of_measurement') ?? '%'",
        "charge_limit_settable": "=slice(charge_limit_id, 0, 7) == 'number.' && charge_limit_ready",
        "charge_limit_text": "=charge_limit_numeric == null ? ''"
                             " : str(round(charge_limit_numeric)) + ' ' + charge_limit_unit",
        "charge_limit_minus": "=clamp(charge_limit_value - charge_limit_step, charge_limit_min, charge_limit_max)",
        "charge_limit_plus": "=clamp(charge_limit_value + charge_limit_step, charge_limit_min, charge_limit_max)",
        # Charge current limit
        "charge_current_id": "=config.charge_current ?? ''",
        "charge_current_ready": ready("charge_current_id"),
        "charge_current_numeric": "=charge_current_id == '' ? null : num(state(charge_current_id))",
        "charge_current_value": "=charge_current_numeric ?? (num(attr(charge_current_id, 'min')) ?? 0)",
        "charge_current_min": "=num(attr(charge_current_id, 'min')) ?? 0",
        "charge_current_max": "=num(attr(charge_current_id, 'max')) ?? 48",
        "charge_current_step": "=num(attr(charge_current_id, 'step')) ?? 1",
        "charge_current_unit": "=attr(charge_current_id, 'unit_of_measurement') ?? 'A'",
        "charge_current_settable": "=slice(charge_current_id, 0, 7) == 'number.' && charge_current_ready",
        "charge_current_text": "=charge_current_numeric == null ? ''"
                               " : str(round(charge_current_numeric)) + ' ' + charge_current_unit",
        "charge_current_minus": "=clamp(charge_current_value - charge_current_step, charge_current_min, charge_current_max)",
        "charge_current_plus": "=clamp(charge_current_value + charge_current_step, charge_current_min, charge_current_max)",
        # Charger readings
        "charger_power_id": "=config.charger_power ?? ''",
        "charger_power_ready": ready("charger_power_id"),
        "charger_power_value": "=charger_power_id == '' ? null : num(state(charger_power_id))",
        "charger_power_unit": "=attr(charger_power_id, 'unit_of_measurement') ?? 'kW'",
        "charger_power_text": "=charger_power_value == null ? ''"
                              " : fixed(charger_power_value, 1) + ' ' + charger_power_unit",
        "charge_rate_id": "=config.charge_rate ?? ''",
        "charge_rate_ready": ready("charge_rate_id"),
        "charge_rate_value": "=charge_rate_id == '' ? null : num(state(charge_rate_id))",
        "charge_rate_unit": "=attr(charge_rate_id, 'unit_of_measurement') ?? 'mph'",
        "charge_rate_text": "=charge_rate_value == null ? '' : fixed(charge_rate_value,"
                            " charge_rate_value % 1 == 0 ? 0 : 1) + ' ' + charge_rate_unit",
        "charge_energy_id": "=config.charge_energy ?? ''",
        "charge_energy_ready": ready("charge_energy_id"),
        "charge_energy_value": "=charge_energy_id == '' ? null : num(state(charge_energy_id))",
        "charge_energy_unit": "=attr(charge_energy_id, 'unit_of_measurement') ?? 'kWh'",
        "charge_energy_text": "=charge_energy_value == null ? '' : fixed(charge_energy_value,"
                              " charge_energy_value % 1 == 0 ? 0 : 1) + ' ' + charge_energy_unit",
        "charger_voltage_id": "=config.charger_voltage ?? ''",
        "charger_voltage_ready": ready("charger_voltage_id"),
        "charger_voltage_value": "=charger_voltage_id == '' ? null : num(state(charger_voltage_id))",
        "charger_voltage_unit": "=attr(charger_voltage_id, 'unit_of_measurement') ?? 'V'",
        "charger_voltage_text": "=charger_voltage_value == null ? ''"
                                " : str(round(charger_voltage_value)) + ' ' + charger_voltage_unit",
        "charger_current_id": "=config.charger_current ?? ''",
        "charger_current_ready": ready("charger_current_id"),
        "charger_current_value": "=charger_current_id == '' ? null : num(state(charger_current_id))",
        "charger_current_unit": "=attr(charger_current_id, 'unit_of_measurement') ?? 'A'",
        "charger_current_text": "=charger_current_value == null ? ''"
                                " : str(round(charger_current_value)) + ' ' + charger_current_unit",
        # Which sections to show
        "charge_limit_ro": "=charge_limit_ready && !charge_limit_settable && charge_limit_text != ''"
                           " ? 'Limit ' + charge_limit_text : ''",
        "charge_current_ro": "=charge_current_ready && !charge_current_settable && charge_current_text != ''"
                             " ? 'Current limit ' + charge_current_text : ''",
        # One muted line: live readings while charging, plus any read-only limits.
        "info_text": "=join(filter([charging ? charger_power_text : '', charging ? charge_rate_text : '',"
                     " charging ? charge_energy_text : '', charging ? charger_voltage_text : '',"
                     " charging ? charger_current_text : '', charge_limit_ro, charge_current_ro],"
                     " p => p != ''), ' \u00b7 ')",
        "charge_controls": "=charge_switch_ready || charge_limit_settable || charge_current_settable",
        # Climate
        "climate_id": "=config.climate ?? ''",
        "climate_ready": ready("climate_id"),
        "climate_state": "=climate_ready ? str(state(climate_id) ?? '') : ''",
        "climate_on": "=climate_ready && climate_state != 'off'",
        "climate_min": "=num(attr(climate_id, 'min_temp')) ?? 16",
        "climate_max": "=num(attr(climate_id, 'max_temp')) ?? 30",
        "climate_step": "=num(attr(climate_id, 'target_temp_step')) ?? 1",
        "climate_current": "=climate_id == '' ? null : num(attr(climate_id, 'current_temperature'))",
        "climate_target": "=clamp(num(attr(climate_id, 'temperature')) ?? climate_min, climate_min, climate_max)",
        "climate_minus": "=clamp(climate_target - climate_step, climate_min, climate_max)",
        "climate_plus": "=clamp(climate_target + climate_step, climate_min, climate_max)",
        "climate_current_text": "=climate_current == null ? '' : (climate_current % 1 == 0"
                                " ? str(round(climate_current)) : fixed(climate_current, 1)) + '\u00b0'",
        "climate_target_text": "=(climate_target % 1 == 0 ? str(round(climate_target))"
                               " : fixed(climate_target, 1)) + '\u00b0'",
        "climate_hint": "=climate_current_text == '' ? '' : 'Inside ' + climate_current_text",
        # Lock
        "lock_id": "=config.lock ?? ''",
        "lock_ready": ready("lock_id"),
        "lock_state": "=lock_ready ? str(state(lock_id) ?? '') : ''",
        "lock_locked": "=lock_state == 'locked'",
        "frunk_id": "=config.frunk ?? ''",
        "frunk_is_cover": "=slice(frunk_id, 0, 6) == 'cover.'",
        "frunk_ready": "=frunk_id != '' && state(frunk_id) != null && state(frunk_id) != ''"
                       " && state(frunk_id) != 'unavailable' && (!frunk_is_cover || state(frunk_id) != 'unknown')",
        "frunk_state": "=frunk_ready ? str(state(frunk_id) ?? '') : ''",
        "frunk_closed": "=frunk_state == 'closed'",
        "trunk_id": "=config.trunk ?? ''",
        "trunk_is_cover": "=slice(trunk_id, 0, 6) == 'cover.'",
        "trunk_ready": "=trunk_id != '' && state(trunk_id) != null && state(trunk_id) != ''"
                       " && state(trunk_id) != 'unavailable' && (!trunk_is_cover || state(trunk_id) != 'unknown')",
        "trunk_state": "=trunk_ready ? str(state(trunk_id) ?? '') : ''",
        "trunk_closed": "=trunk_state == 'closed'",
        "flash_id": "=config.flash ?? ''",
        "flash_ready": ready("flash_id", allow_unknown=True),
        "honk_id": "=config.honk ?? ''",
        "honk_ready": ready("honk_id", allow_unknown=True),
        "any_action": "=lock_ready || frunk_ready || trunk_ready || flash_ready || honk_ready",
    }


def ring():
    """Battery ring with the percentage centered inside it.

    The ring is one drawing so it can animate: while charging, the filled part breathes, the stretch
    from the level to the charge limit breathes with it, and a bright light grows through that
    stretch. All three channels run only while charging, so an idle card draws no frames.
    """
    stroke = "=ring_width * 100 / ring_size"
    radius = "=50 - ring_width * 50 / ring_size"
    return {
        "type": "stack",
        "children": [
            {
                "type": "vector",
                "align": "center",
                "width": "=ring_size",
                "height": "=ring_size",
                "view_box": [100, 100],
                "channels": {
                    "level": {"follow": "=ring_value", "duration": 600},
                    "grow": {"from": 0, "to": 1, "period": 2000, "while": "=charging"},
                    "pulse": {"wave": True, "min": 0, "max": 1, "period": 1600, "while": "=charging"},
                },
                "ops": [
                    {"type": "arc", "cx": 50, "cy": 50, "r": radius, "start": -90, "sweep": 360,
                     "stroke": "=alpha(skin.muted, 0.22)", "width": stroke},
                    {"type": "arc", "cx": 50, "cy": 50, "r": radius, "start": -90, "sweep": "=360 * anim.level",
                     "stroke": "=ring_color", "width": stroke, "cap": "round",
                     "opacity": "=charging ? 0.55 + 0.45 * anim.pulse : 1"},
                    {"type": "arc", "cx": 50, "cy": 50, "r": radius, "start": "=-90 + 360 * ring_value",
                     "sweep": "=ring_sweep", "stroke": "=ring_color", "width": stroke, "cap": "butt",
                     "visible": "=charging && ring_sweep > 0", "opacity": "=0.15 + 0.5 * anim.pulse"},
                    {"type": "arc", "cx": 50, "cy": 50, "r": radius, "start": "=-90 + 360 * ring_value",
                     "sweep": "=ring_sweep * anim.grow", "stroke": "=mix(ring_color, 'white', 0.7)",
                     "width": stroke, "cap": "butt", "visible": "=charging && ring_sweep > 0",
                     "opacity": "=1 - anim.grow * anim.grow"},
                ],
            },
            {
                "type": "box",
                "position": {"left": 0, "top": 0, "right": 0, "bottom": 0},
                "align": "center",
                "child": {
                    "type": "text",
                    "visible": "=!micro",
                    "text": "=battery_text",
                    "size": "=ring_text_size",
                    "weight": "semibold",
                    "color": "=ring_color",
                    "max_lines": 1,
                },
            },
        ],
    }


def face():
    # The width lets come first: later lets read them, in order.
    lets = {
        # The card knows its width only as grid columns: from 5 up the ring sits beside the name,
        # at 3-4 it is over the name, at 2 it is alone with its percentage and at 1 it is bare.
        "columns": "=config.grid_options.columns ?? 12",
        "grid_rows": "=num(config.grid_options.rows ?? 2) ?? 2",
        "stacked": "=columns <= 4",
        "tiny": "=columns <= 2",
        "micro": "=columns <= 1",
        # One grid row is a compact line: a small ring and the name.
        "inline": "=grid_rows == 1 && columns >= 5",
        "ring_size": "=size.disc * (inline ? 1.15 : columns >= 5 ? 2.0 : columns == 4 ? 1.9"
                     " : columns == 3 ? 1.7 : columns == 2 ? 1.15 : 0.5)",
    }
    lets.update(COMMON_LETS)
    lets.update({k: v for k, v in RING_LETS.items() if k not in lets})
    return {
        "type": "box",
        # Every layout is the same height whatever the car is doing, so centering keeps the rings of
        # neighbouring cards level. In a card sized to its content this changes nothing.
        "align": "center",
        "padding": "=tiny ? [4, 4] : inline ? [6, 12] : [10, 12]",
        "radius": "=size.radius",
        "let": lets,
        "child": {
            "type": "column",
            "align": "stretch",
            "children": [
                {
                    "type": "column",
                    "visible": "=stacked && !inline",
                    "align": "center",
                    "gap": 4,
                    "children": [
                        ring(),
                        {"type": "text", "text": "=title_text", "visible": "=!tiny", "align": "center",
                         "size": "=size.state", "max_lines": 1, "color": "=skin.muted"},
                    ],
                },
                {
                    "type": "row",
                    "visible": "=!stacked && !inline",
                    "align": "center",
                    "gap": 12,
                    "children": [
                        ring(),
                        {
                            "type": "column",
                            "align": "start",
                            "gap": 2,
                            "flex": 1,
                            "children": [
                                {"type": "text", "text": "=title_text", "size": "=size.name * 1.15", "weight": "semibold",
                                 "line_height": 1.15, "max_lines": 2, "color": "=skin.text"},
                                {"type": "text", "text": "=hint_text", "visible": "=hint_text != ''",
                                 "size": "=size.state", "max_lines": 2, "color": "=skin.muted"},
                            ],
                        },
                    ],
                },
                {
                    "type": "row",
                    "visible": "=inline",
                    "align": "center",
                    "gap": 12,
                    "children": [
                        ring(),
                        {
                            "type": "column",
                            "align": "start",
                            "flex": 1,
                            "children": [
                                {"type": "text", "text": "=title_text", "size": "=size.name", "weight": "semibold",
                                 "line_height": 1.1, "max_lines": 1, "color": "=skin.text"},
                                {"type": "text", "text": "=hint_text", "visible": "=hint_text != ''",
                                 "size": "=size.state * 0.92", "line_height": 1.1, "max_lines": 1,
                                 "color": "=skin.muted"},
                            ],
                        },
                    ],
                },
            ],
        },
    }


def perform(service, entity_expr, data=None, confirmation=None):
    tap = {
        "action": "perform-action",
        "perform_action": service,
        "target": {"entity_id": entity_expr},
    }
    if data:
        tap["data"] = data
    if confirmation:
        tap["confirmation"] = {"text": confirmation}
    return tap


def label_text(text, size="=size.state", weight="semibold", color="=skin.text", **extra):
    block = {"type": "text", "text": text, "size": size, "weight": weight, "color": color, "max_lines": 1}
    block.update(extra)
    return block


def toggle_row(visible, icon, icon_color, label, hint, value, service, entity_expr, confirmation, trailing=None):
    """A native switch row: the skin draws the toggle, which flips the entity with a static service."""
    texts = [label_text(label)]
    if hint:
        texts.append(label_text(hint, weight="regular", color="=skin.muted", visible="=" + hint[1:] + " != ''"))
    children = [
        {"type": "icon", "icon": icon, "size": 20, "color": icon_color},
        {"type": "column", "align": "start", "flex": 1, "children": texts},
    ]
    if trailing:
        children.append(trailing)
    children.append({"type": "toggle", "value": value, "on_change": perform(service, entity_expr, confirmation=confirmation)})
    return {
        "type": "box",
        "visible": visible,
        "child": {"type": "row", "align": "center", "gap": 10, "children": children},
    }


def panel(visible, rows):
    """One skin box holding a few rows. No titles: the rows say what they are."""
    return {
        "type": "box",
        "visible": visible,
        "fill": "=skin.box",
        "padding": [10, 12],
        "radius": "=size.radius",
        "child": {"type": "column", "align": "stretch", "children": rows},
    }


def tile(visible, icon, label, tap, icon_color="=skin.text"):
    """A compact control: an icon over a short label, drawn in the skin's box."""
    return {
        "type": "box",
        "visible": visible,
        "flex": 1,
        "padding": [0, 3],
        "child": {
            "type": "box",
            "fill": "=skin.box",
            "radius": "=size.radius",
            "padding": [10, 2],
            "tap": tap,
            "child": {
                "type": "column",
                "align": "center",
                "children": [
                    {"type": "icon", "icon": icon, "size": 24, "color": icon_color},
                    {"type": "box", "padding": [4, 0, 0, 0],
                     "child": label_text(label, size="=size.state * 0.85", weight="medium", align="center")},
                ],
            },
        },
    }


def step_button(icon, tap):
    return {
        "type": "box",
        "width": 34,
        "height": 34,
        "radius": 999,
        "fill": "=alpha(skin.muted, 0.2)",
        "align": "center",
        "tap": tap,
        "child": {"type": "icon", "icon": icon, "size": 18, "color": "=skin.text"},
    }


def stepper(minus_tap, plus_tap, text_expr):
    """- value + : the same control for the climate target, the charge limit and the charge current."""
    return {
        "type": "row",
        "align": "center",
        "children": [
            step_button("mdi:minus", minus_tap),
            {"type": "box", "width": 64, "align": "center",
             "child": label_text(text_expr, size="=size.name", align="center")},
            step_button("mdi:plus", plus_tap),
        ],
    }


def stepper_row(visible, icon, label, text_expr, entity_expr, minus_expr, plus_expr):
    """A number entity as a label with a stepper, set with number.set_value one step at a time."""
    set_value = lambda v: perform("number.set_value", entity_expr, {"value": v})
    return {
        "type": "box",
        "visible": visible,
        "padding": [3, 0],
        "child": {
            "type": "row",
            "align": "center",
            "gap": 10,
            "children": [
                {"type": "icon", "icon": icon, "size": 20, "color": "=skin.muted"},
                label_text(label, flex=1),
                stepper(set_value(minus_expr), set_value(plus_expr), text_expr),
            ],
        },
    }


def popup():
    lets = dict(COMMON_LETS)
    lets.update(RING_LETS)
    lets.update(role_lets())
    # A smaller ring than the tile's; the percentage still fits inside its stroke.
    lets.update({
        "ring_size": "=size.disc * 1.8",
        "ring_text_size": "=size.state * 0.95",
    })

    banner = {
        "type": "box",
        "visible": "=!configured",
        "child": {
            "type": "row",
            "align": "center",
            "gap": 12,
            "children": [
                {"type": "icon", "icon": "mdi:car-electric", "size": 24, "color": "=skin.muted"},
                label_text("Pick the car's entities in the card settings.", weight="regular", flex=1,
                           max_lines=2),
            ],
        },
    }

    summary = {
        "type": "box",
        "visible": "=configured",
        "child": {
            "type": "row",
            "align": "center",
            "gap": 12,
            "children": [
                ring(),
                {
                    "type": "column",
                    "align": "start",
                    "flex": 1,
                    "children": [
                        label_text("=title_text", size="=size.name"),
                        label_text("=summary_line", weight="regular", color="=skin.muted",
                                   visible="=summary_line != ''"),
                    ],
                },
            ],
        },
    }

    tiles = {
        "type": "row",
        "visible": "=any_action",
        "align": "center",
        "children": [
            tile("=lock_ready && lock_locked", "mdi:lock", "Locked",
                 perform("lock.unlock", "=lock_id", confirmation="='Unlock ' + title_text + '?'")),
            tile("=lock_ready && !lock_locked", "mdi:lock-open-variant", "Unlocked",
                 perform("lock.lock", "=lock_id", confirmation="='Lock ' + title_text + '?'"),
                 icon_color="amber"),
            tile("=frunk_ready && frunk_is_cover && frunk_closed", "mdi:car-door", "Frunk",
                 perform("cover.open_cover", "=frunk_id", confirmation="='Open the frunk of ' + title_text + '?'")),
            tile("=frunk_ready && frunk_is_cover && !frunk_closed", "mdi:car-door", "Frunk open",
                 perform("cover.close_cover", "=frunk_id", confirmation="='Close the frunk of ' + title_text + '?'"), icon_color="amber"),
            tile("=frunk_ready && !frunk_is_cover", "mdi:car-door", "Frunk",
                 perform("button.press", "=frunk_id", confirmation="='Open the frunk of ' + title_text + '?'")),
            tile("=trunk_ready && trunk_is_cover && trunk_closed", "mdi:car-back", "Trunk",
                 perform("cover.open_cover", "=trunk_id", confirmation="='Open the trunk of ' + title_text + '?'")),
            tile("=trunk_ready && trunk_is_cover && !trunk_closed", "mdi:car-back", "Trunk open",
                 perform("cover.close_cover", "=trunk_id", confirmation="='Close the trunk of ' + title_text + '?'"), icon_color="amber"),
            tile("=trunk_ready && !trunk_is_cover", "mdi:car-back", "Trunk",
                 perform("button.press", "=trunk_id", confirmation="='Open the trunk of ' + title_text + '?'")),
            tile("=flash_ready", "mdi:car-light-high", "Flash",
                 perform("button.press", "=flash_id",
                         confirmation="='Flash the lights of ' + title_text + '?'")),
            tile("=honk_ready", "mdi:bullhorn", "Honk",
                 perform("button.press", "=honk_id",
                         confirmation="='Honk the horn of ' + title_text + '?'")),
        ],
    }

    charge = panel("=charge_switch_ready || info_text != ''", [
        {
            "type": "column",
            "align": "stretch",
            "children": [
                toggle_row("=charge_switch_ready", "mdi:ev-station", "=charge_on ? 'green' : skin.muted",
                           "Charging", "=info_text", "=charge_on", "switch.toggle", "=charge_switch_id",
                           "=(charge_on ? 'Stop charging ' : 'Start charging ') + title_text + '?'"),
                {"type": "box", "visible": "=!charge_switch_ready && info_text != ''",
                 "child": label_text("=info_text", weight="regular", color="=skin.muted", max_lines=2)},
            ],
        },
    ])
    climate = panel("=climate_ready", [
        toggle_row("=climate_ready", "mdi:thermostat", "=climate_on ? skin.primary : skin.muted",
                   "Climate", "=climate_hint", "=climate_on", "climate.toggle", "=climate_id",
                   "=(climate_on ? 'Turn off climate for ' : 'Turn on climate for ') + title_text + '?'",
                   trailing=stepper(
                       perform("climate.set_temperature", "=climate_id", {"temperature": "=climate_minus"}),
                       perform("climate.set_temperature", "=climate_id", {"temperature": "=climate_plus"}),
                       "=climate_target_text")),
    ])

    limits = panel("=charge_limit_settable || charge_current_settable", [
        {
            "type": "column",
            "align": "stretch",
            "children": [
                stepper_row("=charge_limit_settable", "mdi:battery-charging-80", "Charge limit",
                            "=charge_limit_text", "=charge_limit_id", "=charge_limit_minus", "=charge_limit_plus"),
                stepper_row("=charge_current_settable", "mdi:current-ac", "Charge current",
                            "=charge_current_text", "=charge_current_id", "=charge_current_minus",
                            "=charge_current_plus"),
            ],
        },
    ])

    return {
        "type": "box",
        "padding": [12, 16],
        "radius": "=size.radius",
        "let": lets,
        "child": {
            "type": "column",
            "align": "stretch",
            "gap": 10,
            "children": [
                {"type": "column", "align": "stretch", "children": [banner, summary]},
                tiles,
                charge,
                climate,
                limits,
            ],
        },
    }


def ungap(node):
    """Kiosk Satellite puts a row's or column's gap before hidden children too, so a gap becomes
    leading padding on a box around each child after the first, which carries its visibility."""
    if not isinstance(node, dict):
        return node
    for key in ("child", "template"):
        if isinstance(node.get(key), dict):
            ungap(node[key])
    kids = node.get("children")
    if isinstance(kids, list):
        for kid in kids:
            ungap(kid)
        gap = node.get("gap", 0)
        if node.get("type") in ("row", "column") and gap and len(kids) > 1:
            row = node["type"] == "row"
            wrapped = [kids[0]]
            for kid in kids[1:]:
                box = {"type": "box", "padding": [0, 0, 0, gap] if row else [gap, 0, 0, 0], "child": kid}
                for key in ("visible", "flex"):
                    if key in kid:
                        box[key] = kid[key]
                wrapped.append(box)
            node["children"] = wrapped
            del node["gap"]
    return node


def render():
    """The two templates as the files hold them."""
    out = {}
    # Indent 1 keeps the popup with its many entity lets well inside the host's 64 KB
    # template limit while staying readable when diffed.
    for name, template in (("vehicle.json", face()), ("vehicle-details.json", popup())):
        out[name] = json.dumps(ungap(template), ensure_ascii=False, indent=1) + "\n"
    return out


if __name__ == "__main__":
    (ROOT / "assets" / "cards").mkdir(parents=True, exist_ok=True)
    for name, text in render().items():
        (ROOT / "assets" / "cards" / name).write_text(text, encoding="utf-8")
        print(name, len(text.encode("utf-8")), "bytes")
