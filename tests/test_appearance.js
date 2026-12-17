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
  const config = { ...CONFIG, ...overrides, grid_options: { columns, ...(overrides.grid_options || {}) } };
  return lets(template, { ...helpers(entities), config, size, skin });
}

const face = (changes = {}, overrides = {}, columns = 12) =>
  scopeFor(summary, car(changes), overrides, columns);
const details = (changes = {}, overrides = {}, columns = 12) =>
  scopeFor(popup, car(changes), overrides, columns);

// A tile: the outer box carries `visible`, the inner one the tap.
function tapRow(service, label) {
  const outer = blocks(popup).find(
    (b) => b.type === "box" && b.flex === 1 && b.child && b.child.tap && b.child.tap.perform_action === service &&
      blocks(b).some((k) => k.type === "text" && k.text === label),
  );
  assert.ok(outer, `no ${service} tile labelled ${label}`);
  return { visible: outer.visible, tap: outer.child.tap };
}

// A panel: the skin box that holds a few rows, found by when it shows.
function panel(visible) {
  const box = blocks(popup).find((b) => b.type === "box" && b.fill === "=skin.box" && b.visible === visible);
  assert.ok(box, `no panel shown when ${visible}`);
  return box;
}

const CHARGE = "=charge_switch_ready || info_text != ''";
const CLIMATE = "=climate_ready";
const LIMITS = "=charge_limit_settable || charge_current_settable";
const TILES = "=any_action";

// The - and + buttons of a stepper row, found by the entity they set.
function stepButtons(entityExpr) {
  return blocks(popup).filter((b) => b.tap && b.tap.perform_action === "number.set_value" &&
    b.tap.target.entity_id === entityExpr);
}

// ---------------------------------------------------------------------------
// The face

test("title falls back to Vehicle when no name is set", () => {
  assert.equal(face().title_text, "Three");
  assert.equal(face({}, { vehicle_name: "" }).title_text, "Vehicle");
});

test("time left to charge can be a timestamp or a number of hours, minutes or seconds", () => {
  const charging = { "sensor.car_charging": { state: "charging", attributes: {} } };
  const eta = (state, attributes = {}) => face({ ...charging, "sensor.car_eta": { state, attributes } }).eta_text;
  assert.equal(eta("2.5"), "2 h 30 min");
  assert.equal(eta("2.5", { unit_of_measurement: "h" }), "2 h 30 min");
  assert.equal(eta("45", { unit_of_measurement: "min" }), "45 min");
  assert.equal(eta("3600", { unit_of_measurement: "s" }), "1 h");
  assert.equal(eta("0"), "");
  assert.equal(eta("unknown"), "");
});

test("while charging, a light grows from the end of the level toward the charge limit", () => {
  const charging = { "sensor.car_charging": { state: "charging", attributes: {} } };
  const at = (changes, overrides = {}) => face({ ...charging, ...changes }, overrides);
  // 75% charging to\u00a080%: the last 5% of the ring, 18 degrees.
  assert.equal(at({}).charge_target, 80);
  assert.equal(at({}).ring_sweep, 18);
  // With no limit it heads for full.
  assert.equal(at({}, { charge_limit: "" }).charge_target, 100);
  assert.equal(at({}, { charge_limit: "" }).ring_sweep, 90);
  // A limit at or below the level leaves nothing to grow into.
  assert.equal(at({ "number.car_limit": { state: "60", attributes: {} } }).ring_sweep, 0);
  assert.equal(face({}, {}).ring_sweep, 18);

  const ring = blocks(summary).find((b) => b.type === "vector");
  const [track, level, zone, glow] = ring.ops;
  assert.equal(evaluate(zone.visible, at({})), true);
  assert.equal(evaluate(zone.visible, face()), false);
  assert.equal(evaluate(zone.visible, at({ "number.car_limit": { state: "60", attributes: {} } })), false);
  // Every moving channel but the level's easing runs only while charging, so an idle card draws no frames.
  assert.equal(ring.channels.grow.while, "=charging");
  assert.equal(ring.channels.pulse.while, "=charging");
  assert.equal(ring.channels.pulse.wave, true);
  assert.equal(ring.channels.level.follow, "=ring_value");
  // The filled ring breathes only while charging and is steady otherwise.
  assert.equal(level.sweep, "=360 * anim.level");
  assert.equal(evaluate(level.opacity, { ...at({}), anim: { pulse: 0 } }), 0.55);
  assert.equal(evaluate(level.opacity, { ...at({}), anim: { pulse: 1 } }), 1);
  assert.equal(evaluate(level.opacity, { ...face(), anim: { pulse: 0 } }), 1);
  assert.equal(track.sweep, 360);
  // The stretch to the limit breathes, and a light fills it from the end of the level.
  assert.equal(zone.start, "=-90 + 360 * ring_value");
  assert.equal(zone.sweep, "=ring_sweep");
  assert.equal(zone.opacity, "=0.15 + 0.5 * anim.pulse");
  assert.equal(glow.start, "=-90 + 360 * ring_value");
  assert.equal(glow.sweep, "=ring_sweep * anim.grow");
  assert.equal(glow.opacity, "=1 - anim.grow * anim.grow");
});

test("the ring is green from 50%, amber from 10% and red below, charging or not", () => {
  const pct = (state) => face({ "sensor.car_battery": { state, attributes: { unit_of_measurement: "%" } } });
  assert.equal(pct("100").ring_color, "green");
  assert.equal(pct("50").ring_color, "green");
  assert.equal(pct("49").ring_color, "amber");
  assert.equal(pct("10").ring_color, "amber");
  assert.equal(pct("9").ring_color, "red");
  assert.equal(pct("0").ring_color, "red");
  const lowCharging = face({
    "sensor.car_battery": { state: "8", attributes: { unit_of_measurement: "%" } },
    "sensor.car_charging": { state: "charging", attributes: {} },
  });
  // Charging does not change the color; the comet shows it.
  assert.equal(lowCharging.ring_color, "red");
  assert.equal(lowCharging.ring_value, 0.08);
  const missing = face({ "sensor.car_battery": { state: "unavailable", attributes: {} } });
  assert.equal(missing.battery_text, "--");
  assert.equal(missing.ring_value, 0);
assert.equal(missing.ring_color, "muted");
});

test("the face guides to settings until a battery sensor is picked", () => {
  const scope = face({}, NO_ROLES);
  assert.equal(scope.configured, false);
  assert.equal(scope.hint_text, "Pick a battery sensor in settings");
  assert.equal(scope.battery_text, "--");
  assert.equal(scope.ring_value, 0);
  assert.equal(scope.ring_color, "muted");
  assert.equal(scope.detail_text, "");
  // The tile itself is read-only; its tap opens the popup.
  assert.equal(summary.tap, undefined);
  assert.equal(blocks(summary).some((b) => b.type === "image"), false);
});

test("the tile is the ring, its percentage and the name: nothing else when parked", () => {
  const scope = face();
  assert.equal(scope.configured, true);
  assert.equal(scope.battery_text, "75%");
  assert.equal(scope.ring_value, 0.75);
  assert.equal(scope.ring_color, "green");
  assert.equal(scope.hint_text, "");
  assert.equal(scope.status_text, "");
  assert.equal(scope.detail_text, "");
  assert.equal(scope.range_text, "203 mi");
  assert.equal(face({ "sensor.car_range": { state: "203.6", attributes: {} } }).range_text, "204");
  assert.equal(face({ "sensor.car_range": { state: "unavailable", attributes: { unit_of_measurement: "mi" } } })
    .range_text, "");
  // With only a battery sensor picked the tile is the same.
  const bare = face({}, { ...NO_ROLES, battery_level: "sensor.car_battery" });
  assert.equal(bare.battery_text, "75%");
  assert.equal(bare.hint_text, "");
  // No layout carries a status line: the only texts are the percentage, the name and the hint.
  const texts = new Set(blocks(summary).filter((b) => b.type === "text").map((b) => b.text));
  assert.deepEqual([...texts].sort(), ["=battery_text", "=hint_text", "=title_text"]);
});

test("charging is the ring's animation, so the word is gone; the time left reads to the limit", () => {
  const charging = face({ "sensor.car_charging": { state: "charging", attributes: {} } });
  assert.equal(charging.charging, true);
  assert.equal(charging.status_text, "");
  assert.equal(charging.eta_text, "1 h 20 min");
  assert.equal(charging.detail_text, "1 h 20 min to\u00a080%");
  // Without a limit entity it can only say full.
  const noLimit = face({ "sensor.car_charging": { state: "charging", attributes: {} } }, { charge_limit: "" });
  assert.equal(noLimit.detail_text, "Full in 1 h 20 min");
  const eta = (state) => face({
    "sensor.car_charging": { state: "charging", attributes: {} },
    "sensor.car_eta": { state, attributes: {} },
  });
  assert.equal(eta("2026-12-15T20:00:00Z").eta_text, "2 h");
  assert.equal(eta("2026-12-15T18:45:00Z").eta_text, "45 min");
  // A past or missing ETA leaves nothing to say.
  assert.equal(eta("2026-12-15T17:50:00Z").eta_text, "");
  assert.equal(eta("unavailable").detail_text, "");
  // Not charging: the ETA is ignored even when the sensor has a stale value.
  assert.equal(face().eta_minutes, null);
  assert.equal(face().detail_text, "");
});

test("a trip takes the popup line while driving: the sensor's text, or a countdown to its arrival", () => {
  const roles = { trip: "sensor.car_trip", location: "device_tracker.car" };
  const trip = (state, changes = {}, overrides = roles, attributes = {}) => details({
    "sensor.car_trip": { state, attributes },
    "device_tracker.car": { state: "not_home", attributes: {} },
    ...changes,
  }, overrides);

  const text = trip("Home 6:42 PM \u00b7 Costco");
  assert.equal(text.trip_kind, "text");
  assert.equal(text.driving, true);
  assert.equal(text.summary_line, "Home 6:42 PM \u00b7 Costco");

  // Parked at home, a stale trip says nothing.
  const home = trip("Home 6:42 PM", { "device_tracker.car": { state: "home", attributes: {} } });
  assert.equal(home.at_home, true);
  assert.equal(home.driving, false);
  assert.equal(home.summary_line, "");
  // With no location picked, a trip with something to say is shown.
  assert.equal(trip("Home 6:42 PM", {}, { trip: "sensor.car_trip", location: "" }).driving, true);
  // Plugged in, the car is not driving, whatever the sensor says.
  assert.equal(trip("Home 6:42 PM", { "sensor.car_charging": { state: "charging", attributes: {} } }).driving, false);

  // Empty values are not trips.
  for (const state of ["", "unknown", "unavailable", "none", "No ETA", "N/A"]) {
    assert.equal(trip(state).trip_text, "", state);
    assert.equal(trip(state).driving, false, state);
  }
  // No trip entity at all.
  assert.equal(face().driving, false);

  // A timestamp or a number of minutes or hours becomes a countdown.
  assert.equal(trip("2026-12-15T18:14:00Z").trip_text, "Arrives in 14 min");
  assert.equal(trip("2026-12-15T19:35:00Z").trip_text, "Arrives in 1 h 35 min");
  assert.equal(trip("2026-12-15T17:50:00Z").trip_text, "");
  assert.equal(trip("95").trip_text, "Arrives in 1 h 35 min");
  assert.equal(trip("1.5", {}, roles, { unit_of_measurement: "h" }).trip_text, "Arrives in 1 h 30 min");
  assert.equal(trip("0").trip_text, "");
});

test("charging states read in words, except charging itself", () => {
  const status = (state) => face({ "sensor.car_charging": { state, attributes: {} } });
  assert.equal(status("starting").status_text, "Starting to charge");
  assert.equal(status("starting").charging, true);
  assert.equal(status("on").status_text, "");
  assert.equal(status("on").charging, true);
  assert.equal(status("stopped").status_text, "Charge stopped");
  assert.equal(status("stopped").charging, false);
  assert.equal(status("complete").status_text, "Charge complete");
  assert.equal(status("complete").status_color, "text");
  assert.equal(status("disconnected").status_text, "");
  assert.equal(status("no_power").status_text, "No power");
  assert.equal(status("off").status_text, "");
  assert.equal(status("unknown").status_text, "");
  assert.equal(status("unavailable").status_text, "");
  assert.equal(status("heating").status_text, "Heating");
  assert.equal(status("heating").status_color, "muted");
});

test("the face adapts to its width in grid columns", () => {
  const at = (columns) => face({}, {}, columns);
  // Ring beside the name from 5 columns, over it at 3-4, name dropped at 2, bare at 1.
  assert.deepEqual([12, 8, 6, 5, 4, 3, 2, 1].map((c) => at(c).stacked), [false, false, false, false, true, true, true, true]);
  assert.equal(at(2).tiny, true);
  assert.equal(at(3).tiny, false);
  assert.equal(at(1).micro, true);
  assert.equal(at(2).micro, false);
  // The ring shrinks with the card so it never overflows a narrow tile.
  assert.deepEqual([12, 6, 4, 3, 2, 1].map((c) => at(c).ring_size), [80, 80, 76, 68, 46, 20]);
  for (const columns of [12, 6, 4, 3, 2]) assert.ok(at(columns).ring_text_size >= 9);
  assert.equal(at(12).ring_width, 5);
  assert.equal(at(1).ring_width, 4);

  const stacked = blocks(summary).find((b) => b.visible === "=stacked && !inline");
  assert.deepEqual(blocks(stacked).filter((b) => b.type === "text").map((b) => b.text), ["=battery_text", "=title_text"]);
  assert.equal(stacked.children[0].type, "stack");
  const percent = blocks(summary).find((b) => b.text === "=battery_text");
  assert.equal(evaluate(percent.visible, at(1)), false);
  assert.equal(evaluate(percent.visible, at(2)), true);
});

test("a one-row card is a single compact line: a small ring and the name", () => {
  const oneRow = (columns, rows = 1) => face({}, { grid_options: { rows } }, columns);
  assert.equal(oneRow(12).inline, true);
  assert.equal(oneRow(5).inline, true);
  assert.equal(oneRow(4).inline, false);
  assert.equal(oneRow(12, 2).inline, false);
  assert.equal(oneRow(12, "auto").inline, false);
  assert.equal(oneRow(12).ring_size, 46);
  const inline = blocks(summary).find((b) => b.visible === "=inline");
  assert.deepEqual(blocks(inline).filter((b) => b.type === "text").map((b) => b.text),
    ["=battery_text", "=title_text", "=hint_text"]);
  // The other layouts step aside.
  for (const variant of blocks(summary).filter((b) => /^=!?stacked/.test(b.visible || ""))) {
    assert.equal(evaluate(variant.visible, oneRow(12)), false);
  }
});

test("hidden blocks take no room: columns and rows carry no gap", () => {
  // Kiosk Satellite adds a gap before hidden children too, so spacing lives on each child
  // after the first, and that first child must always show or its sibling's padding is stray.
  for (const template of [summary, popup]) {
    for (const block of blocks(template)) {
      if (block.type !== "row" && block.type !== "column") continue;
      assert.equal(block.gap ?? 0, 0);
      const kids = block.children || [];
      const padded = kids.slice(1).some((k) => k.type === "box" && Array.isArray(k.padding) && k.padding.length === 4 && k.child && !k.fill);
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
  for (const visible of [CHARGE, CLIMATE, LIMITS]) assert.equal(evaluate(panel(visible).visible, scope), false);
  assert.equal(evaluate(blocks(popup).find((b) => b.visible === TILES).visible, scope), false);
});

test("the popup summarises battery, charging and range on one line", () => {
  const charging = details({ "sensor.car_charging": { state: "charging", attributes: {} } });
  const banner = blocks(popup).find((b) => b.visible === "=!configured");
  const summaryBox = blocks(popup).find((b) => b.visible === "=configured");
  assert.equal(evaluate(banner.visible, charging), false);
  assert.equal(evaluate(summaryBox.visible, charging), true);
  assert.equal(charging.summary_line, "1 h 20 min to\u00a080%");
  assert.equal(details().summary_line, "");
  assert.equal(details({ "sensor.car_charging": { state: "unknown", attributes: {} } }).summary_line, "");
  const level = blocks(summaryBox).find((b) => b.type === "vector").ops[1];
  assert.equal(charging.ring_value, 0.75);
  assert.equal(evaluate(level.stroke, charging), "green");
  // The popup's smaller ring leaves clear room around "100%" inside its 5dp stroke.
  assert.equal(charging.ring_size, 72);
  assert.ok(charging.ring_text_size * 3.6 < charging.ring_size - 2 * 5 - 12);
});

test("the charging switch is a native toggle that flips the switch entity", () => {
  const row = blocks(popup).find((b) => b.type === "box" && b.visible === "=charge_switch_ready");
  assert.ok(row, "no charge switch row");
  const toggle = blocks(row).find((b) => b.type === "toggle");
  assert.equal(toggle.value, "=charge_on");
  assert.equal(toggle.on_change.perform_action, "switch.toggle");
  assert.equal(toggle.on_change.target.entity_id, "=charge_switch_id");
  assert.equal(evaluate(toggle.on_change.confirmation.text, details()), "Start charging Three?");
  assert.equal(evaluate(toggle.on_change.confirmation.text, details({ "switch.car_charge": { state: "on", attributes: {} } })),
    "Stop charging Three?");
  assert.ok(blocks(row).some((b) => b.type === "text" && b.text === "Charging"));
  assert.equal(evaluate(row.visible, details()), true);
  assert.equal(details().charge_on, false);
  const on = details({ "switch.car_charge": { state: "on", attributes: {} } });
  assert.equal(evaluate(toggle.value, on), true);
  const missing = details({}, { ...NO_ROLES, battery_level: "sensor.car_battery" });
  assert.equal(missing.charge_controls, false);
  assert.equal(evaluate(row.visible, missing), false);
  assert.equal(evaluate(panel(CHARGE).visible, missing), false);
  const unavailable = details({ "switch.car_charge": { state: "unavailable", attributes: {} } });
  assert.equal(evaluate(row.visible, unavailable), false);
});

test("a number entity gets a charge limit stepper and reports its own limits", () => {
  const scope = details();
  assert.equal(scope.charge_limit_ready, true);
  assert.equal(scope.charge_limit_settable, true);
  assert.equal(scope.charge_limit_value, 80);
  assert.equal(scope.charge_limit_text, "80 %");
  assert.equal(scope.charge_limit_min, 50);
  assert.equal(scope.charge_limit_max, 100);
  assert.equal(scope.charge_limit_step, 1);
  assert.equal(scope.charge_limit_ro, "");
  assert.equal(evaluate(panel(LIMITS).visible, scope), true);

  assert.equal(blocks(popup).some((b) => b.type === "slider"), false);
  const [minus, plus] = stepButtons("=charge_limit_id");
  assert.equal(minus.tap.data.value, "=charge_limit_minus");
  assert.equal(plus.tap.data.value, "=charge_limit_plus");
  assert.equal(minus.tap.confirmation, undefined);
  assert.equal(scope.charge_limit_minus, 79);
  assert.equal(scope.charge_limit_plus, 81);
  // The stepper stops at the entity's own limits.
  const atMax = details({ "number.car_limit": { state: "100", attributes: { min: 50, max: 100, step: 5 } } });
  assert.equal(atMax.charge_limit_plus, 100);
  assert.equal(atMax.charge_limit_minus, 95);
  const atMin = details({ "number.car_limit": { state: "50", attributes: { min: 50, max: 100, step: 5 } } });
  assert.equal(atMin.charge_limit_minus, 50);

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

test("a read-only charge limit sensor shows in the info line, not as a stepper", () => {
  const scope = details(
    { "sensor.car_limit": { state: "80", attributes: { unit_of_measurement: "%" } } },
    { ...NO_ROLES, battery_level: "sensor.car_battery", charge_limit: "sensor.car_limit" },
  );
  assert.equal(scope.charge_limit_ready, true);
  assert.equal(scope.charge_limit_settable, false);
  assert.equal(scope.info_text, "Limit 80 %");
  assert.equal(evaluate(panel(CHARGE).visible, scope), true);
  assert.equal(evaluate(panel(LIMITS).visible, scope), false);
  // Without a switch the info line stands alone.
  const alone = blocks(popup).find((b) => b.visible === "=!charge_switch_ready && info_text != ''");
  assert.equal(evaluate(alone.visible, scope), true);
});

test("the charge current limit stepper works like the charge limit", () => {
  const scope = details();
  assert.equal(scope.charge_current_settable, true);
  assert.equal(scope.charge_current_value, 32);
  assert.equal(scope.charge_current_min, 0);
  assert.equal(scope.charge_current_max, 48);
  assert.equal(scope.charge_current_step, 1);
  assert.equal(scope.charge_current_text, "32 A");
  const [minus, plus] = stepButtons("=charge_current_id");
  assert.equal(minus.tap.data.value, "=charge_current_minus");
  assert.equal(plus.tap.data.value, "=charge_current_plus");
  assert.equal(scope.charge_current_minus, 31);
  assert.equal(scope.charge_current_plus, 33);
  assert.equal(details({ "number.car_current": { state: "48", attributes: { min: 0, max: 48, step: 1 } } })
    .charge_current_plus, 48);
  const bare = details({ "number.car_current": { state: "16", attributes: {} } });
  assert.equal(bare.charge_current_max, 48);
  assert.equal(bare.charge_current_unit, "A");
  assert.equal(bare.charge_current_text, "16 A");
  const readOnly = details(
    { "sensor.car_current": { state: "16", attributes: { unit_of_measurement: "A" } } },
    { ...NO_ROLES, battery_level: "sensor.car_battery", charge_current: "sensor.car_current" },
  );
  assert.equal(readOnly.charge_current_settable, false);
  assert.equal(readOnly.info_text, "Current limit 16 A");
});

test("charger readings join into one info line that only shows while charging", () => {
  const charging = { "sensor.car_charging": { state: "charging", attributes: {} } };
  assert.equal(details(charging).info_text, "11.5 kW \u00b7 12.5 mph \u00b7 28.7 kWh \u00b7 240 V \u00b7 32 A");
  // An idle car has no live readings, only the controls.
  assert.equal(details().info_text, "");
  assert.equal(evaluate(panel(CHARGE).visible, details()), true);

  const whole = details({
    ...charging,
    "sensor.car_power": { state: "0", attributes: { unit_of_measurement: "kW" } },
    "sensor.car_rate": { state: "0", attributes: { unit_of_measurement: "mph" } },
    "sensor.car_energy": { state: "12", attributes: { unit_of_measurement: "kWh" } },
    "sensor.car_voltage": { state: "239.6", attributes: { unit_of_measurement: "V" } },
    "sensor.car_current_a": { state: "31.6", attributes: { unit_of_measurement: "A" } },
  });
  assert.equal(whole.info_text, "0.0 kW \u00b7 0 mph \u00b7 12 kWh \u00b7 240 V \u00b7 32 A");

  // Without unit attributes each reading falls back to its usual unit.
  const bare = details({
    ...charging,
    "sensor.car_power": { state: "7.23", attributes: {} },
    "sensor.car_rate": { state: "4.5", attributes: {} },
    "sensor.car_energy": { state: "1.5", attributes: {} },
    "sensor.car_voltage": { state: "120", attributes: {} },
    "sensor.car_current_a": { state: "10", attributes: {} },
  });
  assert.equal(bare.info_text, "7.2 kW \u00b7 4.5 mph \u00b7 1.5 kWh \u00b7 120 V \u00b7 10 A");

  // Unavailable and unset readings leave the line.
  const partial = details(
    { ...charging, "sensor.car_rate": { state: "unavailable", attributes: { unit_of_measurement: "mph" } } },
    { ...NO_ROLES, battery_level: "sensor.car_battery", charging: "sensor.car_charging",
      charger_power: "sensor.car_power", charge_rate: "sensor.car_rate" },
  );
  assert.equal(partial.info_text, "11.5 kW");
  const none = details(charging, { ...NO_ROLES, battery_level: "sensor.car_battery", charging: "sensor.car_charging" });
  assert.equal(none.info_text, "");
  assert.equal(evaluate(panel(CHARGE).visible, none), false);
});

test("climate is one row: a power toggle, the inside temperature and a stepper", () => {
  const scope = details();
  assert.equal(scope.climate_ready, true);
  assert.equal(scope.climate_on, false);
  assert.equal(scope.climate_step, 1);
  assert.equal(scope.climate_target, 69);
  assert.equal(scope.climate_target_text, "69\u00b0");
  assert.equal(scope.climate_current_text, "60.5\u00b0");
  assert.equal(scope.climate_hint, "Inside 60.5\u00b0");
  assert.equal(scope.climate_minus, 68);
  assert.equal(scope.climate_plus, 70);
  assert.equal(evaluate(panel(CLIMATE).visible, scope), true);

  const toggle = blocks(popup).find((b) => b.type === "toggle" && b.on_change.perform_action === "climate.toggle");
  assert.equal(toggle.on_change.target.entity_id, "=climate_id");
  assert.equal(evaluate(toggle.value, scope), false);
  const warm = details({ "climate.car_climate": { ...CAR["climate.car_climate"], state: "heat_cool" } });
  assert.equal(warm.climate_on, true);
  assert.equal(evaluate(toggle.value, warm), true);

  const [minus, plus] = blocks(popup).filter((b) => b.tap && b.tap.perform_action === "climate.set_temperature");
  assert.equal(minus.tap.target.entity_id, "=climate_id");
  assert.equal(minus.tap.data.temperature, "=climate_minus");
  assert.equal(plus.tap.data.temperature, "=climate_plus");
  assert.equal(minus.tap.confirmation, undefined);
  assert.equal(plus.tap.confirmation, undefined);

  // The stepper stops at the entity's own limits.
  const at = (temperature) => details({ "climate.car_climate": { ...CAR["climate.car_climate"],
    attributes: { ...CAR["climate.car_climate"].attributes, temperature } } });
  assert.equal(at(59).climate_minus, 59);
  assert.equal(at(59).climate_plus, 60);
  assert.equal(at(82.5).climate_plus, 82.5);
  assert.equal(at(82.5).climate_target_text, "82.5\u00b0");

  // Half-degree steps and a whole-number inside temperature.
  const half = details({ "climate.car_climate": { state: "heat",
    attributes: { min_temp: 16, max_temp: 30, target_temp_step: 0.5, temperature: 21.5, current_temperature: 20 } } });
  assert.equal(half.climate_target_text, "21.5\u00b0");
  assert.equal(half.climate_hint, "Inside 20\u00b0");
  assert.equal(half.climate_minus, 21);
  assert.equal(half.climate_plus, 22);

  // Sensible defaults when the entity has no attributes.
  const bare = details({ "climate.car_climate": { state: "off", attributes: {} } });
  assert.equal(bare.climate_min, 16);
  assert.equal(bare.climate_max, 30);
  assert.equal(bare.climate_step, 1);
  assert.equal(bare.climate_target, 16);
  assert.equal(bare.climate_minus, 16);
  assert.equal(bare.climate_plus, 17);
  assert.equal(bare.climate_hint, "");

  const none = details({}, { ...NO_ROLES, battery_level: "sensor.car_battery" });
  assert.equal(none.climate_ready, false);
  assert.equal(evaluate(panel(CLIMATE).visible, none), false);
  const unavailable = details({ "climate.car_climate": { state: "unavailable", attributes: {} } });
  assert.equal(unavailable.climate_ready, false);
});

test("the lock offers one row for the action that applies, with a confirmation", () => {
  const unlock = tapRow("lock.unlock", "Locked");
  const lock = tapRow("lock.lock", "Unlocked");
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
  assert.equal(evaluate(unlock.visible, unlocked), false);
  assert.equal(evaluate(lock.visible, unlocked), true);

  const jammed = details({ "lock.car_lock": { state: "jammed", attributes: {} } });
  assert.equal(evaluate(lock.visible, jammed), true);

  const unavailable = details({ "lock.car_lock": { state: "unavailable", attributes: {} } });
  assert.equal(unavailable.lock_ready, false);
  assert.equal(evaluate(lock.visible, unavailable), false);
  assert.equal(evaluate(unlock.visible, unavailable), false);
});

test("frunk and trunk use covers when they report state and buttons otherwise", () => {
  const openFrunk = tapRow("cover.open_cover", "Frunk");
  const closeFrunk = tapRow("cover.close_cover", "Frunk open");
  const buttonFrunk = tapRow("button.press", "Frunk");
  assert.equal(openFrunk.tap.target.entity_id, "=frunk_id");
  assert.equal(closeFrunk.tap.target.entity_id, "=frunk_id");
  assert.equal(buttonFrunk.tap.target.entity_id, "=frunk_id");
  assert.equal(evaluate(openFrunk.tap.confirmation.text, details()), "Open the frunk of Three?");
  assert.equal(evaluate(closeFrunk.tap.confirmation.text, details()), "Close the frunk of Three?");
  assert.equal(evaluate(buttonFrunk.tap.confirmation.text, details()), "Open the frunk of Three?");

  const frunkScope = details();
  assert.equal(frunkScope.frunk_is_cover, true);
  assert.equal(frunkScope.frunk_closed, true);
  assert.equal(evaluate(openFrunk.visible, frunkScope), true);
  assert.equal(evaluate(closeFrunk.visible, frunkScope), false);
  assert.equal(evaluate(buttonFrunk.visible, frunkScope), false);

  const opened = details({ "cover.car_frunk": { state: "open", attributes: {} } });
  assert.equal(evaluate(openFrunk.visible, opened), false);
  assert.equal(evaluate(closeFrunk.visible, opened), true);
  const opening = details({ "cover.car_frunk": { state: "opening", attributes: {} } });
  assert.equal(opening.frunk_closed, false);
  assert.equal(evaluate(closeFrunk.visible, opening), true);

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
  const trunkOpen = tapRow("cover.open_cover", "Trunk");
  const trunkClose = tapRow("cover.close_cover", "Trunk open");
  const trunkButton = tapRow("button.press", "Trunk");
  const trunkScope = details();
  assert.equal(trunkScope.trunk_closed, false);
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
  const flash = tapRow("button.press", "Flash");
  const honk = tapRow("button.press", "Honk");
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
  assert.equal(evaluate(blocks(popup).find((b) => b.visible === TILES).visible, unavailable), false);
});

test("the tile row appears for any one control and the popup orders its parts", () => {
  const self = (overrides, changes) => details(changes, { ...NO_ROLES, battery_level: "sensor.car_battery", ...overrides });
  const tiles = blocks(popup).find((b) => b.visible === TILES);
  for (const role of [{ lock: "lock.car_lock" }, { flash: "button.car_flash" }, { frunk: "cover.car_frunk" },
    { trunk: "cover.car_trunk" }, { honk: "button.car_honk" }]) {
    const scope = self(role);
    assert.equal(scope.any_action, true);
    assert.equal(evaluate(tiles.visible, scope), true);
  }
  assert.equal(evaluate(panel(CLIMATE).visible, self({ lock: "lock.car_lock" })), false);
  assert.equal(evaluate(panel(CHARGE).visible, self({ lock: "lock.car_lock" })), false);
  assert.equal(self({}).any_action, false);
  assert.equal(evaluate(tiles.visible, self({})), false);

  // Summary, then the quick controls, charging, climate, and the sliders last.
  const column = popup.child;
  assert.deepEqual(column.children.map((k) => (k.visible ?? (k.child && k.child.visible) ?? null)),
    [null, TILES, CHARGE, CLIMATE, LIMITS]);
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
    "climate.toggle",
    "cover.close_cover",
    "cover.open_cover",
    "lock.lock",
    "lock.unlock",
    "number.set_value",
    "switch.toggle",
  ]);
  // Everything that does something asks first; only the - and + steppers act on a tap.
  const steppers = new Set(["number.set_value", "climate.set_temperature"]);
  for (const block of blocks(popup)) {
    const action = block.tap || block.on_change;
    if (!action || action.action !== "perform-action") continue;
    if (steppers.has(action.perform_action)) assert.equal(action.confirmation, undefined, action.perform_action);
    else assert.ok(action.confirmation && action.confirmation.text, `${action.perform_action} asks first`);
  }
  const climate = blocks(popup).find((b) => b.type === "toggle" && b.on_change.perform_action === "climate.toggle");
  assert.equal(evaluate(climate.on_change.confirmation.text, details()), "Turn on climate for Three?");
});
