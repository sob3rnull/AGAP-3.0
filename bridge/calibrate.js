// Calibration page: builds controls from the bridge's installed-position map.
// All serial commands are structured requests validated again by the bridge.
(function () {
  "use strict";
  var Cal = window.AgapCal;
  var $ = function (id) { return document.getElementById(id); };
  var token = "";
  try { token = sessionStorage.getItem("agap-token") || ""; } catch (e) { /* private mode */ }
  var status = null, pollTimer = null, toastTimer = null, renderedMap = "";

  function el(tag, className, text) {
    var n = document.createElement(tag);
    if (className) n.className = className;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function toast(message, bad) {
    var t = $("toast");
    t.textContent = message;
    t.className = "toast show" + (bad ? " bad" : "");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.className = "toast"; }, bad ? 5000 : 2200);
  }
  function api(method, path, body) {
    return fetch(path, {
      method: method, cache: "no-store",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined
    }).then(function (r) {
      return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || "HTTP " + r.status); return j; });
    });
  }
  function ready() { return !!status && status.connected && status.fretboard && status.allow_unconfirmed && !status.busy; }
  function send(body, message) {
    var safeRelease = body.action === "release" && status && status.connected && !status.busy;
    if (!ready() && !safeRelease) { toast("Board is unavailable or busy. STOP remains available.", true); return Promise.resolve(); }
    return api("POST", "/api/command", body).then(function () {
      toast(message || "Sent");
      poll();
    }).catch(function (e) { toast(e.message, true); });
  }
  function number(id, lo, hi) {
    var raw = $(id).value.trim();
    var n = Number(raw);
    if (!/^\d+$/.test(raw) || !Number.isInteger(n) || n < lo || n > hi) {
      toast("Enter a whole number from " + lo + " to " + hi + ".", true);
      return null;
    }
    return n;
  }
  function button(label, action, handler) {
    var b = el("button", "btn", label);
    b.type = "button";
    b.setAttribute("data-cal-action", action);
    b.addEventListener("click", handler);
    return b;
  }

  function renderCoils(positions) {
    var box = $("coils");
    box.replaceChildren();
    positions.forEach(function (p) {
      var card = el("div", "comp-card");
      card.appendChild(el("h3", "", "String " + p.string + " · fret " + p.fret));
      card.appendChild(el("p", "pin", "Driver input D" + p.pin));
      var actions = el("div", "comp-actions");
      actions.appendChild(button("Press", "press", function () {
        send({ action: "press", string: p.string, fret: p.fret }, "Pressed string " + p.string);
      }));
      actions.appendChild(button("Release", "release", function () {
        send({ action: "release", string: p.string, fret: p.fret }, "Released string " + p.string);
      }));
      actions.appendChild(button("Test note", "script", function () {
        send({ action: "script", steps: [
          { action: "press", string: p.string, fret: p.fret },
          { action: "wait", ms: 150 },
          { action: "pluck", string: p.string },
          { action: "wait", ms: 250 },
          { action: "release", string: p.string, fret: p.fret }
        ] }, "Testing string " + p.string + " fret " + p.fret);
      }));
      card.appendChild(actions);
      box.appendChild(card);
    });
  }
  function renderPicks() {
    var box = $("picks");
    box.replaceChildren();
    for (var string = 6; string >= 1; string--) {
      (function (s) {
        var card = el("div", "comp-card");
        card.appendChild(el("h3", "", "String " + s + " · pick D" + (8 - s)));
        var row = el("div", "comp-actions");
        row.appendChild(button("Pluck", "pluck", function () { send({ action: "pluck", string: s }, "Plucked string " + s); }));
        card.appendChild(row);
        ["A", "B"].forEach(function (side) {
          var label = el("label", "angle-row", side + " angle");
          var input = el("input");
          input.type = "number"; input.min = "10"; input.max = "170"; input.inputMode = "numeric";
          input.id = "angle-" + s + "-" + side;
          input.setAttribute("aria-label", "String " + s + " side " + side + " angle");
          input.addEventListener("input", function () { input.dataset.dirty = "1"; });
          label.appendChild(input);
          label.appendChild(button("Set " + side, "pick", function () {
            var angle = number(input.id, 10, 170);
            if (angle !== null) send({ action: "pick", string: s, side: side, angle: angle }, "Set string " + s + " side " + side);
          }));
          card.appendChild(label);
        });
        box.appendChild(card);
      })(string);
    }
  }
  function renderLog(entries) {
    $("log").textContent = entries.map(function (e) { return e.line; }).join("\n");
    entries.forEach(function (e) {
      var m = /^string\s+([1-6])\s+A=(\d+)\s+B=(\d+)/.exec(e.line);
      if (m) ["A", "B"].forEach(function (side, i) {
        var input = $("angle-" + m[1] + "-" + side);
        if (input && input !== document.activeElement && input.dataset.dirty !== "1") input.value = m[i + 2];
      });
      var st = /^bpm=\d+ kick=(\d+) holdDuty=(\d+)/.exec(e.line);
      if (st) {
        if ($("kickMs") !== document.activeElement && $("kickMs").dataset.dirty !== "1") $("kickMs").value = st[1];
        if ($("holdPct") !== document.activeElement && $("holdPct").dataset.dirty !== "1")
          $("holdPct").value = String(Math.floor(Number(st[2]) * 100 / 255));
      }
    });
  }
  function updateScript() {
    var result = Cal.parse($("script").value, status && status.positions);
    $("scriptInfo").textContent = result.ok
      ? result.steps.length + " steps · " + (result.durationMs / 1000).toFixed(2) + " s of waits · releases all at the end"
      : result.error;
    $("scriptInfo").classList.toggle("err", !result.ok);
    $("runScript").disabled = !ready() || !result.ok;
    try { localStorage.setItem("agap-cal-script", $("script").value); } catch (e) { /* private mode */ }
    return result;
  }
  function renderStatus() {
    var state = !status || !status.connected ? "offline" : !status.fretboard || !status.allow_unconfirmed ? "locked" : status.busy ? "busy" : "ready";
    $("led").setAttribute("data-state", state);
    $("statusText").textContent = state === "busy" && status.script_running
      ? "Step " + status.script_step + "/" + status.script_total
      : { offline: "Offline", locked: "Locked", busy: "Busy", ready: "Ready" }[state];
    $("banner").hidden = state === "ready" || state === "busy";
    $("banner").textContent = state === "locked" ? "Calibration requires fretboard mode with --allow-unconfirmed."
      : "The bridge or board is offline. STOP may not reach it.";
    document.querySelectorAll("[data-cal-action]").forEach(function (b) {
      var action = b.getAttribute("data-cal-action");
      b.disabled = !(ready() || (action === "release" && state === "locked"));
    });
    updateScript();
  }
  function poll() {
    clearTimeout(pollTimer);
    if (!token) return;
    api("GET", "/api/status").then(function (st) {
      status = st;
      var map = JSON.stringify(st.positions || []);
      if (map !== renderedMap) { renderedMap = map; renderCoils(st.positions || []); renderPicks(); }
      return api("GET", "/api/log").then(function (data) { renderLog(data.log || []); renderStatus(); });
    }).catch(function (e) {
      if (/token/.test(e.message)) { disconnect(); return; }
      if (status) status.connected = false;
      renderStatus();
    }).then(function () { if (token) pollTimer = setTimeout(poll, status && status.busy ? 500 : 1400); });
  }
  function connect() {
    token = $("token").value.trim() || token;
    api("GET", "/api/status").then(function (st) {
      try { sessionStorage.setItem("agap-token", token); } catch (e) { /* private mode */ }
      status = st;
      $("login").hidden = true; $("calApp").hidden = false; $("stopbar").hidden = false; $("disconnect").hidden = false;
      $("token").value = ""; $("loginError").hidden = true;
      poll();
    }).catch(function (e) {
      $("loginError").textContent = /token/.test(e.message) ? "Wrong token." : "Can't reach the bridge: " + e.message;
      $("loginError").hidden = false;
    });
  }
  function disconnect() {
    clearTimeout(pollTimer);
    token = ""; status = null; renderedMap = "";
    try { sessionStorage.removeItem("agap-token"); } catch (e) { /* ignore */ }
    $("calApp").hidden = true; $("stopbar").hidden = true; $("disconnect").hidden = true; $("login").hidden = false;
    $("statusText").textContent = "Not connected";
    $("led").setAttribute("data-state", "offline");
  }
  function stop() {
    api("POST", "/api/command", { action: "stop" }).then(function () { toast("Stopped"); poll(); })
      .catch(function (e) { toast("STOP failed: " + e.message, true); });
  }

  $("connect").addEventListener("click", connect);
  $("token").addEventListener("keydown", function (e) { if (e.key === "Enter") connect(); });
  $("disconnect").addEventListener("click", disconnect);
  $("stop").addEventListener("click", stop);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && token) stop(); });
  $("readStatus").addEventListener("click", function () {
    $("kickMs").dataset.dirty = ""; $("holdPct").dataset.dirty = "";
    send({ action: "read_status" }, "Reading status");
  });
  $("readPicks").addEventListener("click", function () {
    document.querySelectorAll(".angle-row input").forEach(function (input) { input.dataset.dirty = ""; });
    send({ action: "read_picks" }, "Reading pick angles");
  });
  $("releaseAll").addEventListener("click", function () { send({ action: "release", target: "ALL" }, "Released all"); });
  $("setKick").addEventListener("click", function () {
    var n = number("kickMs", 10, 300); if (n !== null) send({ action: "kick", ms: n }, "Kick set to " + n + " ms");
  });
  $("setHold").addEventListener("click", function () {
    var n = number("holdPct", 10, 100); if (n !== null) send({ action: "hold", percent: n }, "Hold set to " + n + "%");
  });
  $("saveTuning").addEventListener("click", function () { send({ action: "save" }, "SAVE sent; check board log"); });
  ["kickMs", "holdPct"].forEach(function (id) {
    $(id).addEventListener("input", function () { $(id).dataset.dirty = "1"; });
  });
  $("script").addEventListener("input", updateScript);
  $("runScript").addEventListener("click", function () {
    var parsed = updateScript();
    if (parsed.ok) send({ action: "script", steps: parsed.steps }, "Sequence started");
  });
  $("sampleScript").addEventListener("click", function () {
    $("script").value = "# Two notes with separate fretting and picking\nPRESS 6 1\nWAIT 150\nPLUCK 6\nRELEASE 6 1\nWAIT 250\nPRESS 5 3\nWAIT 150\nPLUCK 5\nRELEASE 5 3";
    updateScript();
  });
  try { var draft = localStorage.getItem("agap-cal-script"); if (draft) $("script").value = draft; } catch (e) { /* private mode */ }
  updateScript();
  if (token) { $("token").value = token; connect(); }
})();
