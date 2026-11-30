"use strict";
const assert = require("assert");
const Cal = require("./calibrate_logic.js");
const positions = [{ string: 6, fret: 1, pin: 16 }, { string: 5, fret: 3, pin: 9 }];
let checks = 0;
function check(text, ok) {
  const result = Cal.parse(text, positions);
  assert.strictEqual(result.ok, ok, text);
  checks++;
  return result;
}

const good = check("# comment\nPRESS 6 1\nWAIT 150\nPLUCK 6\nRELEASE 6 1", true);
assert.deepStrictEqual(good.steps, [
  { action: "press", string: 6, fret: 1 }, { action: "wait", ms: 150 },
  { action: "pluck", string: 6 }, { action: "release", string: 6, fret: 1 }
]); checks++;
assert.strictEqual(good.durationMs, 150); checks++;
check("CHORD C\nWAIT 200\nSTRUM U\nRELEASE ALL", true);
check("PRESS 1 1", false);         // no installed coil
check("PRESS 6 1; STOP", false);   // no raw serial commands
check("PLUCK 7", false);
check("WAIT 2001", false);
check("WAIT -1", false);
check("CHORD C\nSTOP", false);   // STOP is always the dedicated button
check("", false);
check(Array(64).fill("PLUCK 6").join("\n"), true);
check(Array(65).fill("PLUCK 6").join("\n"), false);
check(Array(16).fill("WAIT 2000").join("\n"), false);
console.log(checks + " calibration logic checks passed");
