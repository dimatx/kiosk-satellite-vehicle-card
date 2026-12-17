import hashlib
import json
import os
from pathlib import Path
import sys
import unittest
import zipfile


ROOT = Path(__file__).resolve().parents[1]
sdk = os.environ.get("KS_PLUGIN_SDK")
if not sdk:
    raise SystemExit("Set KS_PLUGIN_SDK to the Kiosk Satellite plugin SDK checkout")
sys.path.insert(0, str(Path(sdk) / "tools"))
from community_plugins import validate_manifest, validate_package


class PackageTest(unittest.TestCase):
    def test_built_package_matches_valid_manifest(self):
        manifest = json.loads((ROOT / "kiosk-satellite-plugin.json").read_text(encoding="utf-8"))
        path = ROOT / "dist" / f"{manifest['id']}-{manifest['version']}.zip"
        data = path.read_bytes()
        validate_manifest(manifest)
        validate_package(data, manifest)
        with zipfile.ZipFile(path) as archive:
            self.assertIsNone(archive.testzip())
            names = archive.namelist()
            self.assertNotIn("plugin.jar", names)
            self.assertFalse(any(name.startswith("src/") for name in names))
            self.assertIn("assets/cards/vehicle.json", names)
            self.assertIn("assets/cards/vehicle-details.json", names)
            self.assertIn("assets/icon.png", names)
        expected = path.with_suffix(".zip.sha256").read_text(encoding="utf-8").split()[0]
        self.assertEqual(hashlib.sha256(data).hexdigest(), expected)

    def test_manifest_and_card_settings(self):
        manifest = json.loads((ROOT / "kiosk-satellite-plugin.json").read_text(encoding="utf-8"))
        self.assertEqual(manifest["id"], "ks-vehicle-card")
        # Files-only plugin: no Java entry point and no capabilities beyond the card.
        self.assertNotIn("entryClass", manifest)
        self.assertEqual(manifest["minAppVersion"], "2026.12.18")
        self.assertEqual(manifest["capabilities"], ["dashboard.card"])
        self.assertNotIn("commands", manifest)
        # Every card picks its own car; the plugin itself has no settings.
        self.assertNotIn("settings", manifest)

        cards = {card["key"]: card for card in manifest["dashboard"]["cards"]}
        self.assertEqual(list(cards), ["vehicle"])
        card = cards["vehicle"]
        self.assertEqual(card["name"], "Vehicle")
        self.assertEqual(card["group"], "controls")
        self.assertEqual(card["icon"], "mdi:car-electric")
        self.assertEqual(card["template"], "cards/vehicle.json")
        self.assertEqual(card["size"], {"columns": 12, "rows": "auto"})
        self.assertEqual(card["popup"], {
            "template": "cards/vehicle-details.json",
            "name": "Vehicle",
            "icon": "mdi:car-electric",
        })

        card_settings = {s["key"]: s for s in card["settings"]}
        self.assertEqual(list(card_settings), [
            "vehicle_name", "battery_level", "battery_range", "charging", "time_to_full",
            "trip", "location",
            "charge_switch", "charge_limit", "charge_current", "charger_power", "charge_rate",
            "charge_energy", "charger_voltage", "charger_current", "lock", "climate", "frunk",
            "trunk", "flash", "honk",
        ])
        self.assertEqual(card_settings["vehicle_name"]["type"], "text")
        self.assertEqual(card_settings["vehicle_name"]["default"], "")
        expected_domains = {
            "battery_level": ["sensor", "number"],
            "battery_range": ["sensor", "number"],
            "charging": ["sensor", "binary_sensor", "switch"],
            "time_to_full": ["sensor"],
            "trip": ["sensor"],
            "location": ["device_tracker", "person"],
            "charge_switch": ["switch"],
            "charge_limit": ["number", "sensor"],
            "charge_current": ["number", "sensor"],
            "charger_power": ["sensor", "number"],
            "charge_rate": ["sensor", "number"],
            "charge_energy": ["sensor", "number"],
            "charger_voltage": ["sensor", "number"],
            "charger_current": ["sensor", "number"],
            "lock": ["lock"],
            "climate": ["climate"],
            "frunk": ["cover", "button"],
            "trunk": ["cover", "button"],
            "flash": ["button"],
            "honk": ["button"],
        }
        for key, domains in expected_domains.items():
            setting = card_settings[key]
            self.assertEqual(setting["type"], "entity", key)
            self.assertEqual(setting["domains"], domains, key)
            self.assertEqual(setting["default"], "", key)
        for setting in card["settings"]:
            self.assertNotIn("group", setting)
            self.assertLessEqual(len(setting["name"]), 40)


if __name__ == "__main__":
    unittest.main()
