"""Writes the card templates, assets/cards/vehicle.json and vehicle-details.json.

The JSON files are generated: edit this script, run `python tools/make_templates.py` and commit
both. The face and the popup share the entity lets, the battery ring and the wording of the
charging state, and tests/test_templates.py checks the files match this script's output.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TEAL = "#59aeae"
RED = "#ef5350"
AMBER = "#f59e0b"
GREEN = "#4caf50"

# The vehicle card has no Java code and no published lists: its templates read plain Home
# Assistant entities, so there is nothing to load and nothing to wait for.
COMMON_LETS = {
    "battery_id": "=config.battery_level ?? ''",
    "range_id": "=config.battery_range ?? ''",
    "charging_id": "=config.charging ?? ''",
    "eta_id": "=config.time_to_full ?? ''",
    "configured": "=battery_id != ''",
    "pct": "=battery_id == '' ? null : num(state(battery_id))",
    "battery_text": "=pct == null ? '--' : str(round(pct)) + '%'",
    "ring_value": "=pct == null ? 0 : clamp(pct / 100, 0, 1)",
    "charging_state": "=charging_id == '' ? '' : str(state(charging_id) ?? '')",
    "charging": "=contains(['charging', 'starting', 'on'], charging_state)",
    "status_text": (
        "=charging_state == 'starting' ? 'Starting to charge'"
        " : charging_state == 'charging' || charging_state == 'on' ? 'Charging'"
        " : charging_state == 'stopped' ? 'Charge stopped'"
        " : charging_state == 'complete' ? 'Charge complete'"
        " : charging_state == 'disconnected' ? 'Unplugged'"
        " : charging_state == 'no_power' ? 'No power'"
        " : charging_state == 'off' ? 'Not charging'"
        " : charging_state == '' || charging_state == 'unknown' || charging_state == 'unavailable' ? ''"
        " : upper(slice(charging_state, 0, 1)) + slice(charging_state, 1)"
    ),
    "status_color": "=charging ? skin.primary : charging_state == 'complete' ? skin.text : skin.muted",
 "ring_color": "=charging ? skin.primary : pct != null && pct <= 10 ? skin.amber : pct != null && pct <= 20 ? skin.teal : pct != null ? skin.muted : skin.muted",
 "ring_color": "=charging ? skin.primary : pct != null && pct <= 10 ? skin.amber : pct != null && pct <= 20 ? skin.teal : pct != null ? skin.muted : skin.muted",
    "range_value": "=range_id == '' ? null : num(state(range_id))",
    "range_unit": "=range_id == '' ? '' : (attr(range_id, 'unit_of_measurement') ?? '')",
    "range_text": "=range_value == null ? '' : str(round(range_value)) + (range_unit == '' ? '' : ' ' + range_unit)",
    "eta_raw": "=eta_id == '' ? null : state(eta_id)",
    "eta_minutes": "=charging && eta_raw != null && eta_raw != 'unknown' && eta_raw != 'unavailable'"
                   " ? minutes_until(eta_raw) : null",
    "eta_h": "=eta_minutes == null ? 0 : floor(eta_minutes / 60)",
    "eta_m": "=eta_minutes == null ? 0 : eta_minutes % 60",
    "eta_text": "=eta_minutes == null || eta_minutes <= 0 ? '' : eta_h > 0"
                " ? str(eta_h) + ' h' + (eta_m > 0 ? ' ' + str(eta_m) + ' min' : '')"
                " : str(eta_m) + ' min'",
    "detail_text": "=!configured ? '' : charging && eta_text != '' ? 'Full in ' + eta_text : range_text",
    "headline_text": "=!configured ? 'Pick a battery sensor in settings'"
                     " : status_text != '' ? status_text : (detail_text != '' ? detail_text : battery_text)",
    "sub_text": "=!configured ? '' : status_text != '' ? detail_text : ''",
    "headline_color": "=!configured ? skin.muted : status_text != '' ? status_color : skin.text",
    "title_text": "=(config.vehicle_name ?? '') != '' ? config.vehicle_name : 'Vehicle'",
}

RING_LETS = {
    "ring_size": "=size.disc * 2",
    "ring_text_size": "=size.name * 0.86",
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
        "any_detail": "=charger_power_text != '' || charge_rate_text != '' || charge_energy_text != ''"
                      " || charger_voltage_text != '' || charger_current_text != ''"
                      " || (charge_limit_ready && !charge_limit_settable && charge_limit_text != '')"
                      " || (charge_current_ready && !charge_current_settable && charge_current_text != '')",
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
        "climate_info": "=(climate_on ? 'On' : 'Off')"
                        " + (climate_current_text != '' ? ' \u00b7 Inside ' + climate_current_text : '')",
        # Lock
        "lock_id": "=config.lock ?? ''",
        "lock_ready": ready("lock_id"),
        "lock_state": "=lock_ready ? str(state(lock_id) ?? '') : ''",
        "lock_locked": "=lock_state == 'locked'",
        "lock_hint": "=lock_state == 'locked' ? 'Locked' : lock_state == 'unlocked' ? 'Unlocked'"
                     " : lock_state == '' ? '' : upper(slice(lock_state, 0, 1)) + slice(lock_state, 1)",
        # Frunk: a cover opens and reports closed, a button only opens
        "frunk_id": "=config.frunk ?? ''",
        "frunk_is_cover": "=slice(frunk_id, 0, 6) == 'cover.'",
        "frunk_ready": "=frunk_id != '' && state(frunk_id) != null && state(frunk_id) != ''"
                       " && state(frunk_id) != 'unavailable' && (!frunk_is_cover || state(frunk_id) != 'unknown')",
        "frunk_state": "=frunk_ready ? str(state(frunk_id) ?? '') : ''",
        "frunk_closed": "=frunk_state == 'closed'",
        "frunk_hint": "=!frunk_ready || !frunk_is_cover || frunk_state == '' ? ''"
                      " : upper(slice(frunk_state, 0, 1)) + slice(frunk_state, 1)",
        # Trunk
        "trunk_id": "=config.trunk ?? ''",
        "trunk_is_cover": "=slice(trunk_id, 0, 6) == 'cover.'",
        "trunk_ready": "=trunk_id != '' && state(trunk_id) != null && state(trunk_id) != ''"
                       " && state(trunk_id) != 'unavailable' && (!trunk_is_cover || state(trunk_id) != 'unknown')",
        "trunk_state": "=trunk_ready ? str(state(trunk_id) ?? '') : ''",
        "trunk_closed": "=trunk_state == 'closed'",
        "trunk_hint": "=!trunk_ready || !trunk_is_cover || trunk_state == '' ? ''"
                      " : upper(slice(trunk_state, 0, 1)) + slice(trunk_state, 1)",
        # Buttons: they stay unknown until pressed, which is still available
        "flash_id": "=config.flash ?? ''",
        "flash_ready": ready("flash_id", allow_unknown=True),
        "honk_id": "=config.honk ?? ''",
        "honk_ready": ready("honk_id", allow_unknown=True),
        "any_action": "=lock_ready || frunk_ready || trunk_ready || flash_ready || honk_ready",
    }


def ring():
    """Battery ring with the percentage inside and a bolt while charging."""
    return {
        "type": "stack",
        "children": [
            {
                "type": "arc",
                "align": "center",
                "value": "=ring_value",
                "size": "=ring_size",
                "width": 7,
                "start": -90,
                "sweep": 360,
                "color": "=ring_color",
                "track": "=alpha(skin.muted, 0.22)",
                "animate": 600,
            },
            {
                "type": "column",
                "align": "center",
                "children": [
                    {
                        "type": "text",
                        "text": "=battery_text",
                        "size": "=ring_text_size",
                        "weight": "semibold",
                        "color": "=ring_color",
                        "max_lines": 1,
                    },
                    {
                        "type": "icon",
                        "icon": "mdi:flash",
                        "size": 14,
                        "color": "=ring_color",
                        "visible": "=charging",
                    },
                ],
            },
        ],
    }


def face():
    lets = dict(COMMON_LETS)
    lets.update(RING_LETS)
    lets.update({
        "columns": "=config.grid_options.columns ?? 12",
        "tiny": "=columns <= 2",
    })
    return {
        "type": "box",
        # Top-aligned: in a card of fixed height the face fills it from the top instead of
        # floating in the middle. In a card sized to its content this changes nothing.
        "align": "top-left",
        "padding": "=tiny ? [4, 4] : [10, 12]",
        "radius": "=size.radius",
        "let": lets,
        "child": {
            "type": "column",
            "align": "stretch",
            "children": [
                {
                    "type": "column",
                    "visible": "=tiny",
                    "align": "center",
                    "gap": 4,
                    "children": [
                        ring(),
                        {"type": "text", "text": "=title_text", "size": "=size.state", "max_lines": 1,
                         "color": "=skin.muted"},
                    ],
                },
                {
                    "type": "row",
                    "visible": "=!tiny",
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
                                {"type": "text", "text": "=title_text", "size": "=size.name", "weight": "semibold",
                                 "line_height": 1.15, "max_lines": 1, "color": "=skin.text"},
                                {"type": "text", "text": "=headline_text", "size": "=size.state", "weight": "semibold",
                                 "line_height": 1.2, "max_lines": 1, "color": "=headline_color"},
                                {"type": "text", "text": "=sub_text", "visible": "=sub_text != ''",
                                 "size": "=size.state", "max_lines": 1, "color": "=skin.muted"},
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


def pill(label, visible, tap, fill, color):
    return {
        "type": "box",
        "visible": visible,
        "padding": [8, 14],
        "radius": 999,
        "fill": fill,
        "tap": tap,
        "child": {"type": "text", "text": label, "size": "=size.state", "weight": "semibold",
                  "color": color, "max_lines": 1},
    }


def two_state(first, second):
    """Two versions of a control, only one visible, in a gap-free group."""
    return {"type": "row", "align": "center", "children": [first, second]}


def section(title, rows, visible):
    return {
        "type": "box",
        "visible": visible,
        "fill": "=skin.box",
        "padding": [10, 12],
        "radius": "=size.radius",
        "child": {
            "type": "column",
            "align": "stretch",
            "gap": 8,
            "children": [
                {"type": "text", "text": title, "size": "=size.state", "weight": "semibold",
                 "color": "=skin.muted", "max_lines": 1},
                *rows,
            ],
        },
    }


def slider_row(visible, label, text_expr, value_expr, min_expr, max_expr, step_expr, entity_expr):
    return {
        "type": "box",
        "visible": visible,
        "child": {
            "type": "column",
            "align": "stretch",
            "gap": 4,
            "children": [
                {
                    "type": "row",
                    "align": "center",
                    "gap": 8,
                    "children": [
                        {"type": "text", "text": label, "flex": 1, "size": "=size.state",
                         "color": "=skin.muted", "max_lines": 1},
                        {"type": "text", "text": text_expr, "size": "=size.state", "weight": "semibold",
                         "color": "=skin.text", "max_lines": 1},
                    ],
                },
                {
                    "type": "slider",
                    "value": value_expr,
                    "min": min_expr,
                    "max": max_expr,
                    "step": step_expr,
                    "color": TEAL,
                    "track": "=alpha(skin.muted, 0.25)",
                    "on_change": perform("number.set_value", entity_expr, {"value": "=value"}),
                },
            ],
        },
    }


def detail_row(visible, label, value_expr):
    return {
        "type": "box",
        "visible": visible,
        "padding": [3, 0],
        "child": {
            "type": "row",
            "align": "center",
            "gap": 8,
            "children": [
                {"type": "text", "text": label, "flex": 1, "size": "=size.state",
                 "color": "=skin.muted", "max_lines": 1},
                {"type": "text", "text": value_expr, "size": "=size.state", "weight": "medium",
                 "color": "=skin.text", "max_lines": 1},
            ],
        },
    }


def action_row(visible, icon, label, tap, hint="", color=TEAL):
    children = [
        {"type": "icon", "icon": icon, "size": 20, "color": color},
        {"type": "text", "text": label, "flex": 1, "size": "=size.state", "weight": "semibold",
         "color": "=skin.text", "max_lines": 1},
    ]
    if hint:
        text = {"type": "text", "text": hint, "size": "=size.state", "color": "=skin.muted", "max_lines": 1}
        if hint.startswith("="):
            text["visible"] = "=" + hint[1:] + " != ''"
        children.append(text)
    return {
        "type": "box",
        "visible": visible,
        "padding": [10, 12],
        "radius": "=size.radius",
        "fill": "=alpha(skin.muted, 0.08)",
        "tap": tap,
        "child": {"type": "row", "align": "center", "gap": 8, "children": children},
    }


def step_button(icon, value_expr):
    return {
        "type": "box",
        "width": 38,
        "height": 38,
        "radius": 999,
        "fill": "=alpha(skin.muted, 0.16)",
        "align": "center",
        "tap": perform("climate.set_temperature", "=climate_id", {"temperature": value_expr}),
        "child": {"type": "icon", "icon": icon, "size": 20, "color": "=skin.text"},
    }


def popup():
    lets = dict(COMMON_LETS)
    lets.update(RING_LETS)
    lets.update(role_lets())

    header = {
        "type": "row",
        "align": "center",
        "gap": 10,
        "children": [
            {"type": "text", "text": "=title_text", "flex": 1, "size": "=size.name", "weight": "semibold",
             "max_lines": 1, "color": "=skin.text"},
            {
                "type": "box",
                "visible": "=configured && pct != null",
                "padding": [6, 10],
                "radius": 999,
                "fill": "=alpha(ring_color, 0.16)",
                "child": {"type": "text", "text": "=battery_text", "size": "=size.state", "weight": "semibold",
                          "color": "=ring_color", "max_lines": 1},
            },
        ],
    }

    banner = {
        "type": "box",
        "visible": "=!configured",
        "padding": [12, 14],
        "radius": "=size.radius",
        "fill": "=skin.box",
        "child": {
            "type": "row",
            "align": "center",
            "gap": 12,
            "children": [
                {"type": "icon", "icon": "mdi:car-electric", "size": 24, "color": "=skin.muted"},
                {"type": "text", "text": "Pick the car's entities in the card settings.", "flex": 1,
                 "size": "=size.state", "max_lines": 2, "color": "=skin.text"},
            ],
        },
    }

    summary = {
        "type": "box",
        "visible": "=configured",
        "padding": [10, 12],
        "radius": "=size.radius",
        "fill": "=skin.box",
        "child": {
            "type": "row",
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
                        {"type": "text", "text": "=headline_text", "size": "=size.name", "weight": "semibold",
                         "max_lines": 1, "color": "=headline_color"},
                        {"type": "text", "text": "=sub_text", "visible": "=sub_text != ''",
                         "size": "=size.state", "max_lines": 2, "color": "=skin.muted"},
                    ],
                },
            ],
        },
    }

    charge_rows = [
        {
            "type": "row",
            "visible": "=charge_switch_ready",
            "align": "center",
            "gap": 10,
            "children": [
                {"type": "icon", "icon": "mdi:ev-station", "size": 20,
                 "color": f"=charge_on ? '{GREEN}' : skin.muted"},
                {"type": "text", "text": "=charge_on ? 'Charging on' : 'Charging off'", "flex": 1,
                 "size": "=size.state", "weight": "semibold", "color": "=skin.text", "max_lines": 1},
                two_state(
                    pill("Start charging", "=!charge_on",
                         perform("switch.turn_on", "=charge_switch_id"),
                         f"=alpha('{GREEN}', 0.18)", GREEN),
                    pill("Stop charging", "=charge_on",
                         perform("switch.turn_off", "=charge_switch_id"),
                         "=alpha(skin.muted, 0.18)", "=skin.text"),
                ),
            ],
        },
        slider_row("=charge_limit_settable", "Charge limit", "=charge_limit_text", "=charge_limit_value",
                   "=charge_limit_min", "=charge_limit_max", "=charge_limit_step", "=charge_limit_id"),
        slider_row("=charge_current_settable", "Charge current", "=charge_current_text", "=charge_current_value",
                   "=charge_current_min", "=charge_current_max", "=charge_current_step", "=charge_current_id"),
    ]

    detail_rows = [
        detail_row("=charger_power_ready && charger_power_text != ''", "Power", "=charger_power_text"),
        detail_row("=charge_rate_ready && charge_rate_text != ''", "Rate", "=charge_rate_text"),
        detail_row("=charge_energy_ready && charge_energy_text != ''", "Energy added", "=charge_energy_text"),
        detail_row("=charger_voltage_ready && charger_voltage_text != ''", "Voltage", "=charger_voltage_text"),
        detail_row("=charger_current_ready && charger_current_text != ''", "Current", "=charger_current_text"),
        detail_row("=charge_limit_ready && !charge_limit_settable && charge_limit_text != ''",
                   "Charge limit", "=charge_limit_text"),
        detail_row("=charge_current_ready && !charge_current_settable && charge_current_text != ''",
                   "Charge current limit", "=charge_current_text"),
    ]

    climate_rows = [
        {
            "type": "row",
            "align": "center",
            "gap": 10,
            "children": [
                {"type": "icon", "icon": "mdi:thermostat", "size": 20,
                 "color": f"=climate_on ? '{TEAL}' : skin.muted"},
                {"type": "text", "text": "=climate_info", "flex": 1, "size": "=size.state",
                 "weight": "semibold", "color": "=skin.text", "max_lines": 1},
                two_state(
                    pill("Turn on", "=!climate_on",
                         perform("climate.turn_on", "=climate_id"),
                         f"=alpha('{TEAL}', 0.18)", TEAL),
                    pill("Turn off", "=climate_on",
                         perform("climate.turn_off", "=climate_id"),
                         "=alpha(skin.muted, 0.18)", "=skin.text"),
                ),
            ],
        },
        {
            "type": "row",
            "align": "center",
            "gap": 8,
            "children": [
                step_button("mdi:minus", "=climate_minus"),
                {"type": "text", "text": "=climate_target_text", "flex": 1, "align": "center",
                 "size": "=size.name * 1.25", "weight": "semibold", "color": "=skin.text", "max_lines": 1},
                step_button("mdi:plus", "=climate_plus"),
            ],
        },
    ]

    action_rows = [
        action_row("=lock_ready && lock_locked", "mdi:lock-open-variant", "Unlock",
                   perform("lock.unlock", "=lock_id", confirmation="='Unlock ' + title_text + '?'"),
                   hint="Locked"),
        action_row("=lock_ready && !lock_locked", "mdi:lock", "Lock",
                   perform("lock.lock", "=lock_id", confirmation="='Lock ' + title_text + '?'"),
                   hint="=lock_hint"),
        action_row("=frunk_ready && frunk_is_cover && frunk_closed", "mdi:car-door", "Open frunk",
                   perform("cover.open_cover", "=frunk_id"), hint="Closed"),
        action_row("=frunk_ready && frunk_is_cover && !frunk_closed", "mdi:car-door", "Close frunk",
                   perform("cover.close_cover", "=frunk_id"), hint="=frunk_hint"),
        action_row("=frunk_ready && !frunk_is_cover", "mdi:car-door", "Open frunk",
                   perform("button.press", "=frunk_id")),
        action_row("=trunk_ready && trunk_is_cover && trunk_closed", "mdi:car-back", "Open trunk",
                   perform("cover.open_cover", "=trunk_id"), hint="Closed"),
        action_row("=trunk_ready && trunk_is_cover && !trunk_closed", "mdi:car-back", "Close trunk",
                   perform("cover.close_cover", "=trunk_id"), hint="=trunk_hint"),
        action_row("=trunk_ready && !trunk_is_cover", "mdi:car-back", "Open trunk",
                   perform("button.press", "=trunk_id")),
        action_row("=flash_ready", "mdi:flash", "Flash lights",
                   perform("button.press", "=flash_id", confirmation="='Flash the lights of ' + title_text + '?'")),
        action_row("=honk_ready", "mdi:bullhorn", "Honk horn",
                   perform("button.press", "=honk_id", confirmation="='Honk the horn of ' + title_text + '?'")),
    ]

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
                header,
                banner,
                summary,
                section("Charge", charge_rows, "=charge_controls"),
                section("Charging details", detail_rows, "=any_detail"),
                section("Climate", climate_rows, "=climate_ready"),
                section("Controls", action_rows, "=any_action"),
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
