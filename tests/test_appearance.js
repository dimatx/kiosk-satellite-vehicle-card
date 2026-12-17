const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { test } = require("node:test");

const root = join(__dirname, "..");
const summary = JSON.parse(readFileSync(join(root, "assets", "cards", "vehicle.json")));
const popup = JSON.parse(readFileSync(join(root, "assets", "cards", "vehicle-details.json")));

// The template expressions are a subset of JavaScript expressions, so evaluate them as such.
function evaluate(expression, scope) {
  if (typeof expression !== "string" || !expression.startsWith("=")) return expression;
  const names = Object.keys(scope);
  return Function(...names, `return (${expression.slice(1)});`)(...names.map((n) => scope[n]));
}

function lets(block, scope) {
  const out = { ...scope };
  for (const [name, expression] of Object.entries(block.let || {})) out[name] = evaluate(expression, out);
  return out;
}

// Every block in a template, depth first.
function blocks(node, out = []) {
  if (!node || typeof node !== "object") return out;
  out.push(node);
  for (const child of [node.child, node.template, ...(node.children || [])]) blocks(child, out);
  return out;
}

const size = { row: 48, gap: 8, name: 16, state: 13, radius: 12, disc: 40 };
const skin = { text: "text", muted: "muted", box: "box", primary: "primary" };

// "Now" for the tests: 2026-12-15 13:00 in the kiosk's time (18:00 UTC).
const NOW = Date.UTC(2026, 11, 15, 18, 0);

function helpers(entities) {
  const entity = (id) => (id && entities[id] ? entities[id] : null);
  return {
    state: (id) => (entity(id) ? entity(id).state : null),
    attr: (id, key) => {
      const e = entity(id);
      return e && e.attributes && key in e.attributes ? e.attributes[key] : null;
    },
    name: (id) => (entity(id) && entity(id).name) || "",
    str: (v) => String(v),
    num: (v) => (v == null || v === "" || Number.isNaN(Number(v)) ? null : Number(v)),
    len: (v) => (v == null ? 0 : v.length),
    join: (list, sep) => list.join(sep),
    clamp: (x, lo, hi) => Math.min(hi, Math.max(lo, x)),
    floor: Math.floor,
    ceil: Math.ceil,
    round: Math.round,
    abs: Math.abs,
    max: Math.max,
    min: Math.min,
    fixed: (x, digits) => Number(x).toFixed(digits),
    alpha: (c, v) => `alpha(${c},${v})`,
    lower: (v) => String(v).toLowerCase(),
    upper: (v) => String(v).toUpperCase(),
    contains: (list, v) => list.includes(v),
    slice: (v, a, b) => String(v).slice(a, b),
    filter: (list, fn) => list.filter(fn),
    count: (list, fn) => list.filter(fn).length,
    map: (list, fn) => list.map(fn),
    find: (list, fn) => list.find(fn),
    minutes_until: (t) => Math.floor((Date.parse(t) - NOW) / 60000),
    encode: (v) => encodeURIComponent(v),
  };
}

const CONFIG = {
  vehicle_name: "Three",
  battery_level: "sensor.car_battery",
  battery_range: "sensor.car_range",
  charging: "sensor.car_charging",
  time_to_full: "sensor.car_eta",
  charge_switch: "switch.car_charge",
  charge_limit: "number.car_limit",
  charge_current: "number.car_current",
  charger_power: "sensor.car_power",
  charge_rate: "sensor.car_rate",
  charge_energy: "sensor.car_energy",
  charger_voltage: "sensor.car_voltage",
  charger_current: "sensor.car_current_a",
  lock: "lock.car_lock",
  climate: "climate.car_climate",
  frunk: "cover.car_frunk",
  trunk: "cover.car_trunk",
  flash: "button.car_flash",
  honk: "button.car_honk",
};

// Every role unset, with the name kept.
const NO_ROLES = Object.fromEntries(Object.keys(CONFIG).map((key) => [key, ""]));
NO_ROLES.vehicle_name = "Three";

// A Tesla-like car set of entities, read from Home Assistant.
const CAR = {
  "sensor.car_battery": { state: "75", attributes: { unit_of_measurement: "%" } },
  "sensor.car_range": { state: "202.94", attributes: { unit_of_measurement: "mi" } },
  "sensor.car_charging": { state: "disconnected", attributes: {} },
  "sensor.car_eta": { state: "2026-12-15T19:20:00Z", attributes: {} },
  "switch.car_charge": { state: "off", attributes: {} },
  "number.car_limit": { state: "80", attributes: { min: 50, max: 100, step: 1, unit_of_measurement: "%" } },
  "number.car_current": { state: "32", attributes: { min: 0, max: 48, step: 1, unit_of_measurement: "A" } },
  "sensor.car_power": { state: "11.5", attributes: { unit_of_measurement: "kW" } },
  "sensor.car_rate": { state: "12.5", attributes: { unit_of_measurement: "mph" } },
  "sensor.car_energy": { state: "28.7", attributes: { unit_of_measurement: "kWh" } },
  "sensor.car_voltage": { state: "240", attributes: { unit_of_measurement: "V" } },
  "sensor.car_current_a": { state: "32", attributes: { unit_of_measurement: "A" } },
  "lock.car_lock": { state: "locked", attributes: {} },
  "climate.car_climate": {
    state: "off",
    attributes: { min_temp: 59, max_temp: 82.5, target_temp_step: 1, temperature: 69, current_temperature: 60.5 },
  },
  "cover.car_frunk": { state: "closed", attributes: {} },
  "cover.car_trunk": { state: "open", attributes: {} },
  "button.car_flash": { state: "unknown", attributes: {} },
  "button.car_honk": { state: "unknown", attributes: {} },
};

function car(changes = {}) {
  const out = { ...CAR };
  for (const [id, value] of Object.entries(changes)) {
    if (value === null) delete out[id];
    else out[id] = value;
  }
  return out;
}

function scopeFor(template, entities, overrides = {}, columns = 12) {
  const config = { ...CONFIG, ...overrides, grid_options: { columns } };
  return lets(template, { ...helpers(entities), config, size, skin });
}

const face = (changes = {}, overrides = {}, columns = 12) =>
  scopeFor(summary, car(changes), overrides, columns);
const details = (changes = {}, overrides = {}, columns = 12) =>
  scopeFor(popup, car(changes), overrides, columns);

function tapRow(service, label) {
  const row = blocks(popup).find(
    (b) => b.tap && b.tap.perform_action === service &&
      blocks(b).some((k) => k.type === "text" && k.text === label),
  );
  assert.ok(row, `no ${service} row labelled ${label}`);
  return row;
}

function section(title) {
  const box = blocks(popup).find(
    (b) => b.type === "box" && b.child && b.child.type === "column" &&
      b.child.children && b.child.children[0] && b.child.children[0].type === "text" &&
      b.child.children[0].text === title,
  );
  assert.ok(box, `no ${title} section`);
  return box;
}

function detailRow(label) {
  const box = blocks(popup).find(
    (b) => b.type === "box" && Array.isArray(b.padding) && b.padding[0] === 3 && b.padding[1] === 0 &&
      b.child && b.child.type === "row" &&
      (b.child.children || []).length === 2 &&
      b.child.children[0].type === "text" && b.child.children[0].text === label,
  );
  assert.ok(box, `no detail row labelled ${label}`);
  return box;
}

function detail(scope, label) {
  const box = detailRow(label);
  const value = blocks(box.child.children[1]).find((b) => b.type === "text");
  return {
    visible: evaluate(box.visible, scope),
    value: evaluate(value.text, scope),
  };
}

const sliders = blocks(popup).filter((b) => b.type === "slider");

// ---------------------------------------------------------------------------
// The face

test("title falls back to Vehicle when no name is set", () => {
  assert.equal(face().title_text, "Three");
  assert.equal(face({}, { vehicle_name: "" }).title_text, "Vehicle");
});

test("the face guides to settings until a battery sensor is picked", () => {
  const scope = face({}, NO_ROLES);
  assert.equal(scope.configured, false);
  assert.equal(scope.headline_text, "Pick a battery sensor in settings");
  assert.equal(scope.sub_text, "");
  assert.equal(scope.battery_text, "--");
  assert.equal(scope.ring_value, 0);
  assert.equal(scope.ring_color, "muted");
  assert.equal(scope.detail_text, "");
  // The tile itself is read-only; its tap opens the popup.
  assert.equal(summary.tap, undefined);
  assert.equal(blocks(summary).some((b) => b.type === "image"), false);
});

test("battery level and range show at a glance", () => {
  const scope = face();
  assert.equal(scope.configured, true);
  assert.equal(scope.battery_text, "75%");
  assert.equal(scope.ring_value, 0.75);
  assert.equal(scope.ring_color, "#59aeae");
  assert.equal(scope.range_text, "203 mi");
  assert.equal(scope.status_text, "Unplugged");
  assert.equal(scope.headline_text, "Unplugged");
  assert.equal(scope.sub_text, "203 mi");
  const flat = face({ "sensor.car_range": { state: "203.6", attributes: {} } });
  assert.equal(flat.range_text, "204");
  const unavailable = face({ "sensor.car_range": { state: "unavailable", attributes: { unit_of_measurement: "mi" } } });
  assert.equal(unavailable.range_text, "");
  assert.equal(unavailable.status_text, "Unplugged");
  assert.equal(unavailable.sub_text, "");
});

test("charging shows the state and the time to full, falling back to range", () => {
  const charging = face({ "sensor.car_charging": { state: "charging", attributes: {} } });
  assert.equal(charging.charging, true);
  assert.equal(charging.status_text, "Charging");
  assert.equal(charging.status_color, "#4caf50");
  assert.equal(charging.ring_color, "#4caf50");
  assert.equal(charging.eta_text, "1 h 20 min");
  assert.equal(charging.detail_text, "Full in 1 h 20 min");
  assert.equal(charging.headline_text, "Charging");
  assert.equal(charging.sub_text, "Full in 1 h 20 min");

  const hours = face({
    "sensor.car_charging": { state: "charging", attributes: {} },
    "sensor.car_eta": { state: "2026-12-15T20:00:00Z", attributes: {} },
  });
  assert.equal(hours.eta_text, "2 h");
  const minutes = face({
    "sensor.car_charging": { state: "charging", attributes: {} },
    "sensor.car_eta": { state: "2026-12-15T18:45:00Z", attributes: {} },
  });
  assert.equal(minutes.eta_text, "45 min");
  // A past or missing ETA leaves the range as the second line.
  const past = face({
    "sensor.car_charging": { state: "charging", attributes: {} },
    "sensor.car_eta": { state: "2026-12-15T17:50:00Z", attributes: {} },
  });
  assert.equal(past.eta_text, "");
  assert.equal(past.sub_text, "203 mi");
  const noEta = face({
    "sensor.car_charging": { state: "charging", attributes: {} },
    "sensor.car_eta": { state: "unavailable", attributes: {} },
  });
  assert.equal(noEta.detail_text, "203 mi");
  // Not charging: the ETA is ignored even when the sensor has a stale value.
  const idle = face();
  assert.equal(idle.eta_minutes, null);
  assert.equal(idle.detail_text, "203 mi");
});

test("charging states read in words", () => {
  const status = (state) => face({ "sensor.car_charging": { state, attributes: {} } });
  assert.equal(status("starting").status_text, "Starting to charge");
  assert.equal(status("starting").charging, true);
  assert.equal(status("on").status_text, "Charging");
  assert.equal(status("on").charging, true);
  assert.equal(status("stopped").status_text, "Charge stopped");
  assert.equal(status("stopped").charging, false);
  assert.equal(status("complete").status_text, "Charge complete");
  assert.equal(status("complete").status_color, "#59aeae");
  assert.equal(status("disconnected").status_text, "Unplugged");
  assert.equal(status("no_power").status_text, "No power");
  assert.equal(status("off").status_text, "Not charging");
  assert.equal(status("unknown").status_text, "");
  assert.equal(status("unavailable").status_text, "");
  assert.equal(status("heating").status_text, "Heating");
  // Unknown states leave the headline to the range.
  assert.equal(status("unknown").headline_text, "203 mi");
  assert.equal(status("heating").headline_text, "Heating");
  assert.equal(status("heating").sub_text, "203 mi");
  assert.equal(status("heating").status_color, "muted");
});

test("the ring warns at low battery and turns green while charging", () => {
  const pct = (state) => face({ "sensor.car_battery": { state, attributes: { unit_of_measurement: "%" } } });
  assert.equal(pct("8").ring_color, "#ef5350");
  assert.equal(pct("15").ring_color, "#f59e0b");
  assert.equal(pct("20").ring_color, "#f59e0b");
  assert.equal(pct("21").ring_color, "#59aeae");
  const lowCharging = face({
    "sensor.car_battery": { state: "8", attributes: { unit_of_measurement: "%" } },
    "sensor.car_charging": { state: "charging", attributes: {} },
  });
  assert.equal(lowCharging.ring_color, "#4caf50");
  assert.equal(lowCharging.ring_value, 0.08);
  const missing = face({ "sensor.car_battery": { state: "unavailable", attributes: {} } });
  assert.equal(missing.battery_text, "--");
  assert.equal(missing.ring_value, 0);
  assert.equal(missing.ring_color, "muted");
});

test("with only a battery sensor the headline falls back to the percentage", () => {
  const scope = face({}, { ...NO_ROLES, battery_level: "sensor.car_battery" });
  assert.equal(scope.status_text, "");
  assert.equal(scope.detail_text, "");
  assert.equal(scope.headline_text, "75%");
  assert.equal(scope.headline_color, "text");
  assert.equal(scope.sub_text, "");
});

test("tiny faces are for 1-2 column tiles and show the ring over the name", () => {
  assert.equal(face({}, {}, 2).tiny, true);
  assert.equal(face({}, {}, 3).tiny, false);
  const variants = blocks(summary).filter((b) => b.visible === "=tiny" || b.visible === "=!tiny");
  assert.equal(variants.length, 2);
  const tiny = variants.find((b) => b.visible === "=tiny");
  const texts = blocks(tiny).filter((b) => b.type === "text").map((b) => b.text);
  assert.deepEqual(texts, ["=battery_text", "=title_text"]);
  assert.equal(tiny.children[0].type, "stack");
});

test("hidden blocks take no room: columns and rows carry no gap", () => {
  // Kiosk Satellite adds a gap before hidden children too, so spacing lives on each child
  // after the first, and that first child must always show or its sibling's padding is stray.
  for (const template of [summary, popup]) {
    for (const block of blocks(template)) {
      if (block.type !== "row" && block.type !== "column") continue;
      assert.equal(block.gap ?? 0, 0);
      const kids = block.children || [];
      const padded = kids.slice(1).some((k) => k.type === "box" && Array.isArray(k.padding) && k.child && !k.fill);
      if (padded) assert.equal(kids[0].visible, undefined, JSON.stringify(kids[0]).slice(0, 120));
    }
  }
});

// ---------------------------------------------------------------------------
// The popup

test("the popup asks for entities until a battery sensor is picked", () => {
  const scope = details({}, NO_ROLES);
  const banner = blocks(popup).find((b) => b.visible === "=!configured");
  const summaryBox = blocks(popup).find((b) => b.visible === "=configured");
  assert.equal(evaluate(banner.visible, scope), true);
  assert.equal(evaluate(summaryBox.visible, scope), false);
  assert.ok(JSON.stringify(banner).includes("Pick the car's entities in the card settings."));
  assert.equal(evaluate(section("Charge").visible, scope), false);
  assert.equal(evaluate(section("Charging details").visible, scope), false);
  assert.equal(evaluate(section("Climate").visible, scope), false);
  assert.equal(evaluate(section("Controls").visible, scope), false);
});

test("the popup summarises battery, charging and range", () => {
  const scope = details({ "sensor.car_charging": { state: "charging", attributes: {} } });
  const banner = blocks(popup).find((b) => b.visible === "=!configured");
  const summaryBox = blocks(popup).find((b) => b.visible === "=configured");
  assert.equal(evaluate(banner.visible, scope), false);
  assert.equal(evaluate(summaryBox.visible, scope), true);
  assert.equal(scope.headline_text, "Charging");
  assert.equal(scope.sub_text, "Full in 1 h 20 min");
  const pill = blocks(popup).find((b) => b.visible === "=configured && pct != null");
  assert.equal(evaluate(pill.visible, scope), true);
  assert.equal(evaluate(blocks(pill).find((b) => b.type === "text").text, scope), "75%");
  const ring = blocks(summaryBox).find((b) => b.type === "arc");
  assert.equal(evaluate(ring.value, scope), 0.75);
  assert.equal(evaluate(ring.color, scope), "#4caf50");
  // The ring leaves room for "100%" inside its 7dp stroke.
  assert.equal(scope.ring_size, 80);
  assert.ok(Math.abs(scope.ring_text_size - 13.76) < 1e-9);
  assert.ok(scope.ring_text_size * 3.6 < scope.ring_size - 2 * 7);
});

test("the charging switch has one static button for each state", () => {
  const row = blocks(popup).find((b) => b.type === "row" && b.visible === "=charge_switch_ready");
  assert.ok(row, "no charge switch row");
  const start = blocks(row).find((b) => b.tap && b.tap.perform_action === "switch.turn_on");
  const stop = blocks(row).find((b) => b.tap && b.tap.perform_action === "switch.turn_off");
  assert.ok(start && stop);
  assert.ok(blocks(start).some((b) => b.type === "text" && b.text === "Start charging"));
  assert.ok(blocks(stop).some((b) => b.type === "text" && b.text === "Stop charging"));
  assert.equal(start.tap.target.entity_id, "=charge_switch_id");
  assert.equal(stop.tap.target.entity_id, "=charge_switch_id");
  assert.equal(evaluate(row.visible, details()), true);
  assert.equal(evaluate(start.visible, details()), true);
  assert.equal(evaluate(stop.visible, details()), false);
  assert.equal(details().charge_on, false);
  const on = details({ "switch.car_charge": { state: "on", attributes: {} } });
  assert.equal(on.charge_on, true);
  assert.equal(evaluate(start.visible, on), false);
  assert.equal(evaluate(stop.visible, on), true);
  assert.equal(evaluate(row.visible, on), true);
  // No switch, or an unavailable one, hides the row and the Charge section.
  const missing = details({}, { ...NO_ROLES, battery_level: "sensor.car_battery" });
  assert.equal(missing.charge_controls, false);
  assert.equal(missing.charge_switch_ready, false);
  assert.equal(evaluate(row.visible, missing), false);
  const unavailable = details({ "switch.car_charge": { state: "unavailable", attributes: {} } });
  assert.equal(unavailable.charge_switch_ready, false);
  assert.equal(evaluate(row.visible, unavailable), false);
});

test("a number entity gets a charge limit slider and reports its own limits", () => {
  const scope = details();
  assert.equal(scope.charge_limit_ready, true);
  assert.equal(scope.charge_limit_settable, true);
  assert.equal(scope.charge_limit_value, 80);
  assert.equal(scope.charge_limit_text, "80 %");
  assert.equal(scope.charge_limit_min, 50);
  assert.equal(scope.charge_limit_max, 100);
  assert.equal(scope.charge_limit_step, 1);
  assert.equal(scope.charge_controls, true);
  assert.equal(detail(scope, "Charge limit").visible, false);

  assert.equal(sliders.length, 2);
  const limit = sliders[0];
  assert.equal(limit.value, "=charge_limit_value");
  assert.equal(limit.min, "=charge_limit_min");
  assert.equal(limit.max, "=charge_limit_max");
  assert.equal(limit.step, "=charge_limit_step");
  assert.equal(limit.color, "#59aeae");
  assert.equal(limit.on_change.action, "perform-action");
  assert.equal(limit.on_change.perform_action, "number.set_value");
  assert.equal(limit.on_change.target.entity_id, "=charge_limit_id");
  assert.equal(limit.on_change.data.value, "=value");
  assert.equal(limit.on_change.confirmation, undefined);
  const limitBox = blocks(popup).find((b) => b.visible === "=charge_limit_settable");
  assert.equal(evaluate(limitBox.visible, scope), true);

  // Attributes fall back to sensible defaults when the entity omits them.
  const bare = details({ "number.car_limit": { state: "60", attributes: {} } });
  assert.equal(bare.charge_limit_value, 60);
  assert.equal(bare.charge_limit_min, 50);
  assert.equal(bare.charge_limit_max, 100);
  assert.equal(bare.charge_limit_step, 1);
  assert.equal(bare.charge_limit_unit, "%");
  assert.equal(bare.charge_limit_text, "60 %");
  const unset = details({ "number.car_limit": { state: "", attributes: { min: 40 } } });
  assert.equal(unset.charge_limit_numeric, null);
  assert.equal(unset.charge_limit_value, 40);
});

test("a read-only charge limit sensor shows as a detail row, not a slider", () => {
  const scope = details(
    { "sensor.car_limit": { state: "80", attributes: { unit_of_measurement: "%" } } },
    { ...NO_ROLES, battery_level: "sensor.car_battery", charge_limit: "sensor.car_limit" },
  );
  assert.equal(scope.charge_limit_ready, true);
  assert.equal(scope.charge_limit_settable, false);
  assert.equal(scope.charge_controls, false);
  assert.equal(scope.any_detail, true);
  assert.equal(evaluate(section("Charge").visible, scope), false);
  assert.equal(evaluate(section("Charging details").visible, scope), true);
  const row = detail(scope, "Charge limit");
  assert.equal(row.visible, true);
  assert.equal(row.value, "80 %");
  const sliderBox = blocks(popup).find((b) => b.visible === "=charge_limit_settable");
  assert.equal(evaluate(sliderBox.visible, scope), false);
});

test("the charge current limit slider works like the charge limit", () => {
  const scope = details();
  assert.equal(scope.charge_current_settable, true);
  assert.equal(scope.charge_current_value, 32);
  assert.equal(scope.charge_current_min, 0);
  assert.equal(scope.charge_current_max, 48);
  assert.equal(scope.charge_current_step, 1);
  assert.equal(scope.charge_current_text, "32 A");
  const current = sliders[1];
  assert.equal(current.value, "=charge_current_value");
  assert.equal(current.min, "=charge_current_min");
  assert.equal(current.max, "=charge_current_max");
  assert.equal(current.step, "=charge_current_step");
  assert.equal(current.on_change.perform_action, "number.set_value");
  assert.equal(current.on_change.target.entity_id, "=charge_current_id");
  assert.equal(current.on_change.data.value, "=value");
  const bare = details({ "number.car_current": { state: "16", attributes: {} } });
  assert.equal(bare.charge_current_min, 0);
  assert.equal(bare.charge_current_max, 48);
  assert.equal(bare.charge_current_step, 1);
  assert.equal(bare.charge_current_unit, "A");
  assert.equal(bare.charge_current_text, "16 A");
  const readOnly = details(
    { "sensor.car_current": { state: "16", attributes: { unit_of_measurement: "A" } } },
    { ...NO_ROLES, battery_level: "sensor.car_battery", charge_current: "sensor.car_current" },
  );
  assert.equal(readOnly.charge_current_settable, false);
  assert.equal(readOnly.charge_controls, false);
  const row = detail(readOnly, "Charge current limit");
  assert.equal(row.visible, true);
  assert.equal(row.value, "16 A");
});

test("charger readings format with their units and hide when unavailable", () => {
  const scope = details();
  assert.equal(scope.any_detail, true);
  assert.equal(detail(scope, "Power").value, "11.5 kW");
  assert.equal(detail(scope, "Rate").value, "12.5 mph");
  assert.equal(detail(scope, "Energy added").value, "28.7 kWh");
  assert.equal(detail(scope, "Voltage").value, "240 V");
  assert.equal(detail(scope, "Current").value, "32 A");
  assert.equal(evaluate(section("Charging details").visible, scope), true);
  for (const label of ["Power", "Rate", "Energy added", "Voltage", "Current"]) {
    assert.equal(detail(scope, label).visible, true);
  }

  const whole = details({
    "sensor.car_power": { state: "0", attributes: { unit_of_measurement: "kW" } },
    "sensor.car_rate": { state: "0", attributes: { unit_of_measurement: "mph" } },
    "sensor.car_energy": { state: "12", attributes: { unit_of_measurement: "kWh" } },
    "sensor.car_voltage": { state: "239.6", attributes: { unit_of_measurement: "V" } },
    "sensor.car_current_a": { state: "31.6", attributes: { unit_of_measurement: "A" } },
  });
  assert.equal(whole.charger_power_text, "0.0 kW");
  assert.equal(whole.charge_rate_text, "0 mph");
  assert.equal(whole.charge_energy_text, "12 kWh");
  assert.equal(whole.charger_voltage_text, "240 V");
  assert.equal(whole.charger_current_text, "32 A");

  // Without unit attributes each reading falls back to its usual unit.
  const bare = details({
    "sensor.car_power": { state: "7.23", attributes: {} },
    "sensor.car_rate": { state: "4.5", attributes: {} },
    "sensor.car_energy": { state: "1.5", attributes: {} },
    "sensor.car_voltage": { state: "120", attributes: {} },
    "sensor.car_current_a": { state: "10", attributes: {} },
  });
  assert.equal(bare.charger_power_text, "7.2 kW");
  assert.equal(bare.charge_rate_text, "4.5 mph");
  assert.equal(bare.charge_energy_text, "1.5 kWh");
  assert.equal(bare.charger_voltage_text, "120 V");
  assert.equal(bare.charger_current_text, "10 A");

  const none = details({}, { ...NO_ROLES, battery_level: "sensor.car_battery" });
  assert.equal(none.any_detail, false);
  assert.equal(evaluate(section("Charging details").visible, none), false);
  const partial = details(
    { "sensor.car_rate": { state: "unavailable", attributes: { unit_of_measurement: "mph" } } },
    { ...NO_ROLES, battery_level: "sensor.car_battery", charger_power: "sensor.car_power",
      charge_rate: "sensor.car_rate" },
  );
  assert.equal(partial.charger_power_ready, true);
  assert.equal(partial.charge_rate_ready, false);
  assert.equal(detail(partial, "Power").visible, true);
  assert.equal(detail(partial, "Rate").visible, false);
  const dead = details(
    { "sensor.car_power": { state: "unavailable", attributes: {} },
      "sensor.car_rate": { state: "unavailable", attributes: {} } },
    { ...NO_ROLES, battery_level: "sensor.car_battery", charger_power: "sensor.car_power",
      charge_rate: "sensor.car_rate" },
  );
  assert.equal(dead.any_detail, false);
});

test("climate shows the inside temperature, a power toggle and a stepper", () => {
  const scope = details();
  assert.equal(scope.climate_ready, true);
  assert.equal(scope.climate_on, false);
  assert.equal(scope.climate_step, 1);
  assert.equal(scope.climate_target, 69);
  assert.equal(scope.climate_target_text, "69\u00b0");
  assert.equal(scope.climate_current_text, "60.5\u00b0");
  assert.equal(scope.climate_info, "Off \u00b7 Inside 60.5\u00b0");
  assert.equal(scope.climate_minus, 68);
  assert.equal(scope.climate_plus, 70);
  assert.equal(evaluate(section("Climate").visible, scope), true);

  const onRow = tapRow("climate.turn_on", "Turn on");
  const offRow = tapRow("climate.turn_off", "Turn off");
  assert.equal(onRow.tap.target.entity_id, "=climate_id");
  assert.equal(offRow.tap.target.entity_id, "=climate_id");
  assert.equal(evaluate(onRow.visible, scope), true);
  assert.equal(evaluate(offRow.visible, scope), false);
  const warm = details({ "climate.car_climate": { ...CAR["climate.car_climate"], state: "heat_cool" } });
  assert.equal(warm.climate_on, true);
  assert.equal(warm.climate_info, "On \u00b7 Inside 60.5\u00b0");
  assert.equal(evaluate(onRow.visible, warm), false);
  assert.equal(evaluate(offRow.visible, warm), true);

  const [minus, plus] = blocks(popup).filter((b) => b.tap && b.tap.perform_action === "climate.set_temperature");
  assert.equal(minus.tap.target.entity_id, "=climate_id");
  assert.equal(minus.tap.data.temperature, "=climate_minus");
  assert.equal(plus.tap.data.temperature, "=climate_plus");
  assert.equal(minus.tap.confirmation, undefined);
  assert.equal(plus.tap.confirmation, undefined);

  // The stepper stops at the entity's own limits.
  const atMin = details({ "climate.car_climate": { ...CAR["climate.car_climate"],
    attributes: { ...CAR["climate.car_climate"].attributes, temperature: 59 } } });
  assert.equal(atMin.climate_minus, 59);
  assert.equal(atMin.climate_plus, 60);
  const atMax = details({ "climate.car_climate": { ...CAR["climate.car_climate"],
    attributes: { ...CAR["climate.car_climate"].attributes, temperature: 82.5 } } });
  assert.equal(atMax.climate_plus, 82.5);
  assert.equal(atMax.climate_target_text, "82.5\u00b0");

  // Half-degree steps and a whole-number inside temperature.
  const half = details({ "climate.car_climate": { state: "heat",
    attributes: { min_temp: 16, max_temp: 30, target_temp_step: 0.5, temperature: 21.5, current_temperature: 20 } } });
  assert.equal(half.climate_target_text, "21.5\u00b0");
  assert.equal(half.climate_current_text, "20\u00b0");
  assert.equal(half.climate_minus, 21);
  assert.equal(half.climate_plus, 22);
  assert.equal(half.climate_info, "On \u00b7 Inside 20\u00b0");

  // Sensible defaults when the entity has no attributes.
  const bare = details({ "climate.car_climate": { state: "off", attributes: {} } });
  assert.equal(bare.climate_min, 16);
  assert.equal(bare.climate_max, 30);
  assert.equal(bare.climate_step, 1);
  assert.equal(bare.climate_target, 16);
  assert.equal(bare.climate_minus, 16);
  assert.equal(bare.climate_plus, 17);
  assert.equal(bare.climate_current_text, "");
  assert.equal(bare.climate_info, "Off");

  const none = details({}, { ...NO_ROLES, battery_level: "sensor.car_battery" });
  assert.equal(none.climate_ready, false);
  assert.equal(evaluate(section("Climate").visible, none), false);
  const unavailable = details({ "climate.car_climate": { state: "unavailable", attributes: {} } });
  assert.equal(unavailable.climate_ready, false);
  assert.equal(evaluate(section("Climate").visible, unavailable), false);
});

test("the lock offers one row for the action that applies, with a confirmation", () => {
  const unlock = tapRow("lock.unlock", "Unlock");
  const lock = tapRow("lock.lock", "Lock");
  assert.equal(unlock.visible, "=lock_ready && lock_locked");
  assert.equal(lock.visible, "=lock_ready && !lock_locked");
  assert.equal(unlock.tap.target.entity_id, "=lock_id");
  assert.equal(lock.tap.target.entity_id, "=lock_id");
  assert.equal(evaluate(unlock.tap.confirmation.text, details()), "Unlock Three?");
  assert.equal(evaluate(lock.tap.confirmation.text, details()), "Lock Three?");
  assert.equal(evaluate(lock.tap.confirmation.text, details({}, { vehicle_name: "" })), "Lock Vehicle?");

  const locked = details();
  assert.equal(locked.lock_locked, true);
  assert.equal(evaluate(unlock.visible, locked), true);
  assert.equal(evaluate(lock.visible, locked), false);
  const unlocked = details({ "lock.car_lock": { state: "unlocked", attributes: {} } });
  assert.equal(unlocked.lock_locked, false);
  assert.equal(unlocked.lock_hint, "Unlocked");
  assert.equal(evaluate(unlock.visible, unlocked), false);
  assert.equal(evaluate(lock.visible, unlocked), true);
  const hint = blocks(lock).find((b) => b.type === "text" && b.text === "=lock_hint");
  assert.equal(evaluate(hint.text, unlocked), "Unlocked");
  assert.equal(evaluate(hint.visible, unlocked), true);

  const jammed = details({ "lock.car_lock": { state: "jammed", attributes: {} } });
  assert.equal(jammed.lock_hint, "Jammed");
  assert.equal(evaluate(lock.visible, jammed), true);

  const unavailable = details({ "lock.car_lock": { state: "unavailable", attributes: {} } });
  assert.equal(unavailable.lock_ready, false);
  assert.equal(unavailable.lock_hint, "");
  assert.equal(evaluate(lock.visible, unavailable), false);
  assert.equal(evaluate(unlock.visible, unavailable), false);
});

test("frunk and trunk use covers when they report state and buttons otherwise", () => {
  const openFrunk = tapRow("cover.open_cover", "Open frunk");
  const closeFrunk = tapRow("cover.close_cover", "Close frunk");
  const buttonFrunk = blocks(popup).find((b) => b.tap && b.tap.perform_action === "button.press" &&
    blocks(b).some((k) => k.type === "text" && k.text === "Open frunk"));
  assert.ok(buttonFrunk);
  assert.equal(openFrunk.tap.target.entity_id, "=frunk_id");
  assert.equal(closeFrunk.tap.target.entity_id, "=frunk_id");
  assert.equal(buttonFrunk.tap.target.entity_id, "=frunk_id");
  assert.equal(openFrunk.tap.confirmation, undefined);
  assert.equal(closeFrunk.tap.confirmation, undefined);

  const frunkScope = details();
  assert.equal(frunkScope.frunk_is_cover, true);
  assert.equal(frunkScope.frunk_closed, true);
  assert.equal(frunkScope.frunk_hint, "Closed");
  assert.equal(evaluate(openFrunk.visible, frunkScope), true);
  assert.equal(evaluate(closeFrunk.visible, frunkScope), false);
  assert.equal(evaluate(buttonFrunk.visible, frunkScope), false);

  const opened = details({ "cover.car_frunk": { state: "open", attributes: {} } });
  assert.equal(opened.frunk_hint, "Open");
  assert.equal(evaluate(openFrunk.visible, opened), false);
  assert.equal(evaluate(closeFrunk.visible, opened), true);
  const opening = details({ "cover.car_frunk": { state: "opening", attributes: {} } });
  assert.equal(opening.frunk_closed, false);
  assert.equal(opening.frunk_hint, "Opening");
  assert.equal(evaluate(closeFrunk.visible, opening), true);
  const closeHint = blocks(closeFrunk).find((b) => b.type === "text" && b.text === "=frunk_hint");
  assert.equal(evaluate(closeHint.text, opening), "Opening");
  assert.equal(evaluate(closeHint.visible, opening), true);

  // A button entity only opens, and stays ready while its state is unknown.
  const button = details(
    { "button.car_frunk": { state: "unknown", attributes: {} } },
    { frunk: "button.car_frunk" },
  );
  assert.equal(button.frunk_ready, true);
  assert.equal(button.frunk_is_cover, false);
  assert.equal(evaluate(buttonFrunk.visible, button), true);
  assert.equal(evaluate(openFrunk.visible, button), false);
  assert.equal(evaluate(closeFrunk.visible, button), false);

  const deadButton = details(
    { "button.car_frunk": { state: "unavailable", attributes: {} } },
    { frunk: "button.car_frunk" },
  );
  assert.equal(deadButton.frunk_ready, false);
  assert.equal(evaluate(buttonFrunk.visible, deadButton), false);
  const unknownCover = details({ "cover.car_frunk": { state: "unknown", attributes: {} } });
  assert.equal(unknownCover.frunk_ready, false);

  // The trunk mirrors the frunk; the fixture trunk is open.
  const trunkOpen = tapRow("cover.open_cover", "Open trunk");
  const trunkClose = tapRow("cover.close_cover", "Close trunk");
  const trunkButton = blocks(popup).find((b) => b.tap && b.tap.perform_action === "button.press" &&
    blocks(b).some((k) => k.type === "text" && k.text === "Open trunk"));
  assert.ok(trunkButton);
  const trunkScope = details();
  assert.equal(trunkScope.trunk_closed, false);
  assert.equal(trunkScope.trunk_hint, "Open");
  assert.equal(evaluate(trunkOpen.visible, trunkScope), false);
  assert.equal(evaluate(trunkClose.visible, trunkScope), true);
  assert.equal(evaluate(trunkButton.visible, trunkScope), false);
  const trunkClosed = details({ "cover.car_trunk": { state: "closed", attributes: {} } });
  assert.equal(evaluate(trunkOpen.visible, trunkClosed), true);
  assert.equal(evaluate(trunkClose.visible, trunkClosed), false);
  assert.equal(trunkButton.tap.target.entity_id, "=trunk_id");
  const buttonTrunk = details(
    { "button.car_trunk": { state: "unknown", attributes: {} } },
    { trunk: "button.car_trunk" },
  );
  assert.equal(evaluate(trunkButton.visible, buttonTrunk), true);
  assert.equal(evaluate(trunkOpen.visible, buttonTrunk), false);
  assert.equal(evaluate(trunkClose.visible, buttonTrunk), false);
});

test("flash and honk press buttons, ask first and stay ready while unknown", () => {
  const flash = tapRow("button.press", "Flash lights");
  const honk = tapRow("button.press", "Honk horn");
  assert.equal(flash.visible, "=flash_ready");
  assert.equal(honk.visible, "=honk_ready");
  assert.equal(flash.tap.target.entity_id, "=flash_id");
  assert.equal(honk.tap.target.entity_id, "=honk_id");
  const scope = details();
  assert.equal(scope.flash_ready, true);
  assert.equal(scope.honk_ready, true);
  assert.equal(evaluate(flash.tap.confirmation.text, scope), "Flash the lights of Three?");
  assert.equal(evaluate(honk.tap.confirmation.text, scope), "Honk the horn of Three?");
  assert.equal(evaluate(flash.tap.confirmation.text, details({}, { vehicle_name: "" })),
    "Flash the lights of Vehicle?");
  assert.equal(evaluate(flash.visible, scope), true);
  assert.equal(evaluate(honk.visible, scope), true);

  const unavailable = details(
    {
      "button.car_flash": { state: "unavailable", attributes: {} },
      "button.car_honk": { state: "unavailable", attributes: {} },
    },
    {
      ...NO_ROLES, battery_level: "sensor.car_battery",
      flash: "button.car_flash", honk: "button.car_honk",
    },
  );
  assert.equal(unavailable.flash_ready, false);
  assert.equal(unavailable.honk_ready, false);
  assert.equal(evaluate(flash.visible, unavailable), false);
  assert.equal(evaluate(honk.visible, unavailable), false);
  assert.equal(evaluate(section("Controls").visible, unavailable), false);
});

test("the Controls section appears for any one action and the popup orders its sections", () => {
  const self = (overrides, changes) => details(changes, { ...NO_ROLES, battery_level: "sensor.car_battery", ...overrides });
  const lockOnly = self({ lock: "lock.car_lock" });
  assert.equal(lockOnly.any_action, true);
  assert.equal(evaluate(section("Controls").visible, lockOnly), true);
  assert.equal(evaluate(section("Climate").visible, lockOnly), false);
  assert.equal(evaluate(section("Charge").visible, lockOnly), false);
  const flashOnly = self({ flash: "button.car_flash" });
  assert.equal(flashOnly.any_action, true);
  const frunkOnly = self({ frunk: "cover.car_frunk" });
  assert.equal(frunkOnly.any_action, true);
  const trunkOnly = self({ trunk: "cover.car_trunk" });
  assert.equal(trunkOnly.any_action, true);
  const honkOnly = self({ honk: "button.car_honk" });
  assert.equal(honkOnly.any_action, true);
  const none = self({});
  assert.equal(none.any_action, false);
  assert.equal(evaluate(section("Controls").visible, none), false);

  const titles = blocks(popup)
    .filter((b) => b.type === "box" && b.child && b.child.type === "column" &&
      b.child.children && b.child.children[0] && b.child.children[0].type === "text" &&
      typeof b.child.children[0].text === "string" && !b.child.children[0].text.startsWith("="))
    .map((b) => b.child.children[0].text);
  assert.deepEqual(titles, ["Charge", "Charging details", "Climate", "Controls"]);
});

test("every action names a static service and targets its role's entity", () => {
  const services = new Set();
  for (const block of blocks(popup)) {
    const tap = block.tap || block.on_change;
    if (!tap || tap.action !== "perform-action") continue;
    assert.equal(tap.perform_action.startsWith("="), false, `expression service in ${JSON.stringify(tap)}`);
    services.add(tap.perform_action);
    assert.ok(tap.target && typeof tap.target.entity_id === "string");
    assert.ok(!Array.isArray(tap.target.entity_id), "one entity per action");
  }
  assert.deepEqual([...services].sort(), [
    "button.press",
    "climate.set_temperature",
    "climate.turn_off",
    "climate.turn_on",
    "cover.close_cover",
    "cover.open_cover",
    "lock.lock",
    "lock.unlock",
    "number.set_value",
    "switch.turn_off",
    "switch.turn_on",
  ]);
  // Only the lock and the two beacons ask first; the rest act on a deliberate tap.
  const confirmed = blocks(popup)
    .filter((b) => (b.tap || b.on_change) && (b.tap || b.on_change).confirmation)
    .map((b) => b.tap.perform_action);
  assert.deepEqual(confirmed, ["lock.unlock", "lock.lock", "button.press", "button.press"]);
});
