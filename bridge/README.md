# AGAP remote-control bridge

Lets you drive the robot from a phone or another computer.

```
browser / phone --HTTP--> bridge (Pi or PC next to the robot) --USB serial--> Mega firmware
```

The bridge runs on the machine plugged into the Mega. There is no cloud
server to build or pay for: to reach the bridge from outside your network,
put it behind a tunnel or VPN (Tailscale, Cloudflare Tunnel, SSH) instead of
opening a router port. The bridge has no TLS of its own.

## Run it

```bash
pip install pyserial
python agap_bridge.py --port COM5 --fretboard       # current ten-solenoid firmware
python agap_bridge.py --port COM5                   # the earlier chord-helper firmware
python ../agap.py bridge                            # same, port found for you, fretboard by default
```

It prints a token. Open `http://localhost:8080`, paste the token, and you get the
phone page described below.

For component testing, open `http://localhost:8080/calibrate` with the same
token. The calibration page shows the ten installed fret positions with their
Mega pins, individual press/release/test-note controls, six pick servos with
pluck and A/B angle controls, kick/hold tuning, and an EEPROM save button.
Its text editor runs a timed sequence of `PRESS`, `RELEASE`, `PLUCK`, `STRUM`,
`CHORD`, and `WAIT` steps. For example:

```text
PRESS 6 1
WAIT 150
PLUCK 6
WAIT 200
RELEASE 6 1
```

The editor stores its draft in this browser. The bridge validates the entire
script before sending anything, limits it to 64 steps and 30 seconds of waits,
and sends `STOP` at the end. The fixed STOP button or Esc cancels a running
script. A solenoid also releases after one second in the firmware.

**Two modes.** `--fretboard` (the current build) accepts chord names such as `F#m7`
and the board solves them. Without it the bridge only accepts the labels in
`button_map.json` (the earlier chord-helper build).

**Fretboard mode starts locked.** Until you pass `--allow-unconfirmed`, only
`stop` and `release` are accepted: nothing about this hardware has been checked
locally yet, and a remote operator cannot see the robot. Do the local bring-up
first (`python ../agap.py bringup`), then turn it on.

No board yet? `python agap_bridge.py --simulate --fretboard --allow-unconfirmed`
runs against a stand-in so you can try the page. In fretboard mode the stand-in
answers `CHORD` / `SHOW` / `SEQUENCE` with a fingering line in the firmware's own
format (`Bm -> x 2 0 x 0 2  (cost 18)`, solved by ChordAI over installed positions), so the
page has something real to draw. It does not emulate the firmware's timing or state:
a sequence's chords all appear at once, not one per beat.

**Better: try it on the real firmware logic, no board needed.**

```bash
python ../agap.py demo                       # builds AGAP_Fretboard.ino for this PC and runs the bridge on it
python ../agap.py demo --http-port 8777      # if port 8080 is taken
python agap_bridge.py --sim-exe PATH_TO_BUILT_sim_serve --fretboard --allow-unconfirmed   # the same, by hand
```

The sketch's own parser, chord search and coil logic run on this computer against a mock Arduino
(needs `g++`), so every reply is the firmware's, not a guess. Still no real timing or electronics.

## The phone page ("AGAP Stage")

A musical stage theme: walnut and brass in the dark, warm sheet-music paper in the
light (it follows the phone's setting), with no external fonts, scripts or images, so it
works on a network with no internet.

| Screenshot | |
|---|---|
| ![Desktop, dark](../docs/ui/phone_page_desktop_dark.jpg) | Desktop: the chord **Bm** playing, with its fingering drawn on a fretboard |
| ![Phone, dark](../docs/ui/phone_page_phone_dark.jpg) | Phone, dark theme |
| ![Phone, light and locked](../docs/ui/phone_page_phone_light_locked.jpg) | Phone, light theme, **locked** bridge |

What is on it:

- **Now playing**: the chord name, how many coils press and how many strings ring, an
  easy / moderate / hard badge from the board's own cost figure, and the fingering drawn on
  a fretboard (low E on the left; x = muted, o = open, numbered dots = pressed). It is drawn
  from what the **board actually replied**, not from what the page expected.
- **Strum down / up**, **chord keys** (major, minor, sevenths) and a box for any chord name.
- **Setlist**: tap a preset (Pop, Folk, Blues, Ballad) or type chords, set the tempo, play.
  The chip of the chord the board last reported lights up.
- **STOP** is a large bar fixed to the bottom of the screen at all times, never disabled;
  **Esc** does the same on a keyboard.
- **Honest states.** *Locked* (a fretboard bridge started without `--allow-unconfirmed`)
  disables everything except STOP and Release all, and says why. *Busy* disables everything
  except STOP, matching what the bridge would refuse with 409. *Offline* appears after the
  first failed poll and says whether the bridge or the board link is down, plus that the board
  releases its coils by itself after 1 second.

How it is built: `index.html` (markup), `ui.css` (themes), `ui_logic.js` (every decision:
reading the board's reply, what is allowed in each state, chord and progression rules; no
DOM, so Node can test it) and `app.js` (drawing and fetching only). The bridge serves exactly
only the listed Stage and calibration assets without a token, nothing else on disk, and sends a strict
Content-Security-Policy on every response (own files only, no inline script or style, no
`eval`), so even a page-injection bug could not load or run outside code. The
calibration page uses `calibrate.html`, `calibrate.js`, and `calibrate_logic.js`
under the same policy. The token is kept
only in that browser tab's `sessionStorage`; **Disconnect** removes it. Restart the bridge after
editing the page files: it reads them once at startup.

Options: `--host` (default 127.0.0.1), `--http-port`, `--map`, `--token`
(or `AGAP_BRIDGE_TOKEN`; 16+ characters), `--allow-calib`,
`--allow-unconfirmed`, `--fretboard`.

## What it enforces

| Rule | Why |
|---|---|
| Token on every API call | Anyone who can send a command moves hardware |
| Fixed list of actions; no raw passthrough | A client can't inject a firmware command. In helper mode only labels read from `button_map.json` are written to the port; in fretboard mode names and installed string/fret pairs are validated. The timed editor sends structured steps, never raw serial text |
| STOP always accepted at once, even mid-sequence | Nobody can watch the robot remotely, so cancelling must never be blocked |
| Other commands refused (409) while a sequence runs; rate-limited (429) | Prevents queueing up presses on a robot you can't see |
| Buttons not `"confirmed"` in `button_map.json` refused (403) unless `--allow-unconfirmed` | The chord labels are still unverified guesses (README_AGAP.md step 1) |
| `calib` off unless `--allow-calib`, then capped (fretboard hold <= 1 s, helper hold <= 2 s, reps <= 10, gap >= 0.5 s) | Repeated presses can heat a coil |
| Chord sequence <= 12 chords in fretboard mode; timed script <= 64 steps and 30 seconds of waits; body <= 4 KB | Bounds a bad request |
| Only the Stage and calibration page assets served without a token; strict Content-Security-Policy on every response | No other file on the robot's computer is reachable, and the pages can't run or load outside code |
| STOP sent when the bridge exits; 401 replies delayed | Fail safe; slows token guessing |

The fretboard firmware's own 1-second auto-release still applies underneath all of
this, so a dropped connection mid-chord does not leave a coil on.

## API

All calls need `Authorization: Bearer <token>`.

- `GET /api/status`: connection, busy flag, button list
- `GET /api/log`: the last board replies
- `POST /api/command` with a JSON body, e.g.
  `{"action":"chord","target":"Em"}` (fretboard: any chord name, `F#m7`),
  `{"action":"press","string":6,"fret":1}` (fretboard only),
  `{"action":"sequence","targets":["C","G","Am","F"],"bpm":50}`,
  `{"action":"stop"}`. The calibration page additionally uses `pluck`, `pick`,
  `kick`, `hold`, `read_picks`, `read_status`, `save`, and `script` in fretboard mode.

## Tests

```bash
python -m unittest test_agap_bridge test_agap_ui -v      # no board needed
node ui_logic_test.js
node calibrate_logic_test.js
python -m unittest test_agap_e2e -v                      # page -> bridge -> actual sketch logic (needs g++)
```

`test_agap_ui` covers what the bridge serves (only the approved page files, nothing else, the policy
header), the page source (no external URL, no inline script, style or handler, no `eval` or
`innerHTML`, valid JavaScript, every action the page sends is one the bridge accepts), that
the page's chord-name filter and limits are **identical** to the bridge's, that the page reads
every fingering the simulator prints exactly as ChordAI solved it, and the whole flow over
real HTTP (chord, drawn fingering, locked, busy, STOP). Details and the bugs found are in
[`../docs/TEST_PLAN.md`](../docs/TEST_PLAN.md).

The bridge tests cover auth, command-injection attempts, the allowlist, the unconfirmed and
calib gates, limits, busy/STOP priority, rate limiting, STOP on shutdown, and
the HTTP layer. I also broke the auth check and the STOP priority on purpose
to confirm the tests fail when they should.

## Not verified

None of this has run against a real board. The page has been looked at in the desktop app's
built-in browser (desktop and phone width, dark and light, locked, busy, STOP, bridge killed
mid-session) against the simulator, but not on a real phone, over a tunnel, or in Safari. The serial link to the Mega
(`SerialLink`) has not been exercised, and the remote path has not been
tested over a real tunnel. Do the bench steps in `README_AGAP.md` first.
