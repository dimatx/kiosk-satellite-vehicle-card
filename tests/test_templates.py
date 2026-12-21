import json
from pathlib import Path
import sys
import unittest


ROOT = Path(__file__).resolve().parents[1]
SERVICES = {
    "button.press", "climate.set_temperature", "climate.toggle",
    "cover.close_cover", "cover.open_cover", "lock.lock", "lock.unlock", "number.set_value",
    "switch.toggle",
}


def walk(node):
    if isinstance(node, dict):
        yield node
        for key in ("child", "template"):
            if isinstance(node.get(key), dict):
                yield from walk(node[key])
        for child in node.get("children") or []:
            yield from walk(child)


class TemplatesTest(unittest.TestCase):
    def load(self, name):
        return json.loads((ROOT / "assets" / "cards" / name).read_text(encoding="utf-8"))

    def test_templates_read_plain_entities(self):
        summary = self.load("vehicle.json")
        popup = self.load("vehicle-details.json")
        for template in (summary, popup):
            text = json.dumps(template)
            self.assertIn("state(", text)
            self.assertIn("attr(", text)
            # Files-only plugin: no published data and no card data config.
            self.assertNotIn("data.", text)
            self.assertIn("config.", text)
            # The expression language has no map literals; a `?? {}` default fails to parse.
            self.assertNotIn("?? {}", text)
            self.assertNotIn("ks://plugin/", text)
        # Nothing loops: a looping channel redraws the whole kiosk screen every frame.
        for template in (summary, popup):
            self.assertNotIn('"while"', json.dumps(template))
            self.assertNotIn('"wave"', json.dumps(template))
            self.assertIn('"mdi:lightning-bolt"', json.dumps(template))
        # The tile is read-only; its tap opens the popup.
        self.assertNotIn('"tap"', json.dumps(summary))
        self.assertNotIn('"hold"', json.dumps(summary))

        lets = summary["let"]
        for key in ("battery_id", "range_id", "charging_id", "eta_id", "configured", "pct",
                    "battery_text", "ring_value", "battery_text", "charging", "status_text",
                    "status_color", "ring_color", "range_text", "eta_text", "detail_text",
                    "hint_text", "driving", "title_text", "ring_size",
                    "ring_text_size", "columns", "tiny"):
            self.assertIn(key, lets, key)

        popup_text = json.dumps(popup)
        for key in ("charge_switch_id", "charge_switch_ready", "charge_on", "charge_limit_id",
                    "charge_limit_settable", "charge_current_id", "charge_current_settable",
                    "charger_power_id", "charge_rate_id", "charge_energy_id", "charger_voltage_id",
                    "charger_current_id", "info_text", "charge_controls", "climate_id",
                    "climate_ready", "climate_on", "climate_target", "climate_minus",
                    "climate_plus", "lock_id", "lock_ready", "lock_locked",
                    "frunk_id", "frunk_is_cover", "frunk_closed", "trunk_id", "trunk_is_cover",
                    "flash_id", "flash_ready", "honk_id", "honk_ready", "any_action"):
            self.assertIn(key, popup["let"], key)
        self.assertIn("Pick the car's entities in the card settings.", popup_text)
        self.assertIn("confirmation", popup_text)

    def test_actions_use_static_services_and_confirm_carefully(self):
        popup = self.load("vehicle-details.json")
        seen = set()
        confirmed = []
        for block in walk(popup):
            action = block.get("tap") or block.get("on_change")
            if not action:
                continue
            if "confirmation" in action or "perform_action" in action:
                self.assertEqual(action["perform_action"] in SERVICES, True,
                                 action["perform_action"])
                self.assertFalse(action["perform_action"].startswith("="))
                seen.add(action["perform_action"])
                self.assertIsInstance(action["target"]["entity_id"], str)
                if "confirmation" in action:
                    confirmed.append(action["perform_action"])
        self.assertEqual(seen, SERVICES)
        # Everything that does something asks first; only the steppers do not.
        steppers = {"number.set_value", "climate.set_temperature"}
        for block in walk(popup):
            action = block.get("tap") or block.get("on_change")
            if action and "perform_action" in action:
                self.assertEqual("confirmation" in action, action["perform_action"] not in steppers,
                                 action["perform_action"])
        self.assertEqual(len(confirmed), 12)
        text = json.dumps(popup)
        for phrase in ("'Unlock ' + title_text + '?'", "'Lock ' + title_text + '?'",
                       "'Flash the lights of ' + title_text + '?'",
                       "'Honk the horn of ' + title_text + '?'",
                       "'Open the frunk of ' + title_text + '?'", "'Close the trunk of ' + title_text + '?'",
                       "'Start charging '", "'Turn off climate for '"):
            self.assertIn(phrase, text)

    def test_templates_fit_the_host_limit(self):
        for name in ("vehicle.json", "vehicle-details.json"):
            self.assertLess((ROOT / "assets" / "cards" / name).stat().st_size, 64 * 1024)

    def test_templates_match_their_generator(self):
        sys.path.insert(0, str(ROOT / "tools"))
        from make_templates import render
        for name, text in render().items():
            self.assertEqual((ROOT / "assets" / "cards" / name).read_text(encoding="utf-8"), text,
                             f"{name} is out of date: run python tools/make_templates.py")


if __name__ == "__main__":
    unittest.main()
