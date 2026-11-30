// Text sequence grammar for the calibration page. The bridge independently
// validates every structured step before sending anything to the Mega.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.AgapCal = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var CHORD = /^[A-Ga-g][#b]?[A-Za-z0-9+\-]{0,10}$/;

  function whole(text, lo, hi) {
    if (!/^\d+$/.test(text || "")) return null;
    var n = Number(text);
    return Number.isSafeInteger(n) && n >= lo && n <= hi ? n : null;
  }

  function parse(text, positions) {
    var installed = {};
    (positions || []).forEach(function (p) { installed[p.string + ":" + p.fret] = true; });
    var lines = String(text || "").split(/\r?\n/), steps = [], durationMs = 0;
    for (var i = 0; i < lines.length; i++) {
      var source = lines[i].trim();
      if (!source || source.charAt(0) === "#") continue;
      var t = source.split(/\s+/), op = t[0].toUpperCase(), step = null;
      var s, f, n;
      if (op === "PRESS" || op === "RELEASE") {
        if (op === "RELEASE" && t.length === 2 && t[1].toUpperCase() === "ALL") step = { action: "release", target: "ALL" };
        else {
          s = whole(t[1], 1, 6); f = whole(t[2], 1, 3);
          if (t.length === 3 && s !== null && f !== null && installed[s + ":" + f])
            step = { action: op.toLowerCase(), string: s, fret: f };
        }
      } else if (op === "PLUCK") {
        s = whole(t[1], 1, 6);
        if (t.length === 2 && s !== null) step = { action: "pluck", string: s };
      } else if (op === "STRUM") {
        if (t.length === 2 && /^(D|U)$/i.test(t[1])) step = { action: "strum", direction: t[1].toUpperCase() };
      } else if (op === "CHORD") {
        if (t.length === 2 && CHORD.test(t[1])) step = { action: "chord", target: t[1] };
      } else if (op === "WAIT") {
        n = whole(t[1], 0, 2000);
        if (t.length === 2 && n !== null) { step = { action: "wait", ms: n }; durationMs += n; }
      }
      if (!step) return { ok: false, error: "Line " + (i + 1) + ": unsupported command or position.", steps: [] };
      steps.push(step);
      if (steps.length > 32) return { ok: false, error: "Use at most 32 steps.", steps: [] };
      if (durationMs > 30000) return { ok: false, error: "WAIT steps may total at most 30 seconds.", steps: [] };
    }
    if (!steps.length) return { ok: false, error: "Add at least one step.", steps: [] };
    return { ok: true, steps: steps, durationMs: durationMs };
  }

  return { parse: parse };
});
