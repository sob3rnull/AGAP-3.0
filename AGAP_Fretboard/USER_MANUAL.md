# AGAP Fretboard — step-by-step manual

Bring up the current ten-solenoid build. The wiring and pick angles below come
from the local `AGAP3.0.ino`; the GitHub firmware still needs a physical test.

> **Easiest path:** `python agap.py` in the repo root gives a menu that flashes the
> firmware, checks the connection (read-only) and walks you through the first
> power-up one solenoid at a time, saving what you confirm. The steps below are
> the same procedure by hand, plus the wiring.

## What you need

- Arduino **Mega 2560** and a USB data cable (a PC is needed to flash it, not to
  run it afterwards).
- **10 installed solenoids** with **10 drivers** (logic-level MOSFET or relay + flyback diode each).
- A supply sized for the actual coils and drivers, and a separate
  5-6 V supply for the 6 servos; all grounds joined.
- 6 hobby servos for the AutoStrummer pods; 4 panel buttons (STRUM, NEXT, PREV, STOP).
- The current physical fret assembly. The five-plate list in
  `../docs/HARDWARE_SPECS.md` describes the older 30-solenoid proposal.

## Step 1 — inspect the current assembly

Confirm each of the ten plungers aligns with its intended string and fret.
Check that each plunger moves freely and releases when unpowered.

## Step 2 — confirm the wiring layout

Use the ten-position table in [`README.md`](README.md). String numbers are
guitar numbering: 6 is low E and 1 is high e. D8–D17 are driver **inputs**,
not coil power outputs. D2–D7 go to the six pick servos, low E first.

## Step 3 — flash the firmware, nothing else connected

```bash
python agap.py flash          # or open AGAP_Fretboard.ino in the Arduino IDE
```

Board: *Arduino Mega or Mega 2560*. Then `python agap.py doctor`. It should report
the AGAP fretboard firmware, **10 channels**, and `x 2 0 x 0 2` for Bm.
The doctor never moves anything.

## Step 4 — wire the drivers (power off)

Connect the ten driver inputs per the sparse pin table in [`README.md`](README.md). Check polarity and continuity with a
multimeter before applying power; a reversed flyback diode fails at the first
switch-off. Start with **one** solenoid.

## Step 5 — power up one solenoid at a time

```bash
python agap.py bringup
```

It asks for a safety confirmation, then tests the six pick arms, then **one**
solenoid (string 6 = low E, fret 1) and asks whether it clicked. A failure sends
STOP and tells you which pin to check. Only after one works, test the rest, plate
one at a time. It never energises two coils at once. Results go to `logs/`.

If `PRESS 6 1` moves a different string, check D16 and the string numbering
before changing the firmware.

## Step 6 — tune

Follow [`../docs/TUNING_GUIDE.md`](../docs/TUNING_GUIDE.md): pick arms first, then
`KICK`, then `HOLD`, then settle and tempo; `SAVE` keeps the values. In the
fretboard firmware a single solenoid is `CALIB <string> <fret> <holdMs> <reps>`
(for example `CALIB 6 1 1000 5`).

## Step 7 — play

```text
python agap.py console
agap> show Bm            # fingering only
agap> chord Em           # press and strum
agap> seq C G Am F bpm 60
agap> stop
```

Or press the panel buttons: STRUM, NEXT and PREV step through the progression
(default `C G Am F`; change it with `PROG`), STOP releases everything.

**Without Python: the C++ command-line tool.** One executable, nothing to install but a C++ compiler
(Windows, Linux, macOS, Raspberry Pi):

```text
g++ -std=c++14 -O2 tools/agap_control.cpp -o agap_control        # agap_control.exe on Windows
agap_control ports
agap_control --port COM5 chord Bm            # sends CHORD Bm, then draws the fingering the board answered
agap_control --port COM5 show F#m7           # fingering only, nothing moves
agap_control --port COM5 sequence C G Am F --bpm 60
agap_control --port COM5 press 6 1           # string 6 (low E), fret 1
agap_control --port COM5 stop
```

It checks every argument before opening the port and refuses anything the firmware would refuse
(a sequence over 12 chords, a tempo outside 20-200, a string outside 1-6, a chord name with odd
characters), so a typo costs nothing, not a 2-second board reset. The exit code is 1 if the board
answered `ERR`, so scripts can tell. Add `--helper` for the earlier chord-helper firmware, and it warns
if the board says it runs the other firmware.

## If something goes wrong

| Symptom | Likely cause |
|---|---|
| `doctor` says channels are not 10 | An old build is flashed; run `python agap.py flash` |
| A solenoid does not move on `PRESS` | 12 V off, driver input not on that pin, flyback diode reversed, no common ground |
| Wrong string moves | Plate mounted the other way round, or wires in the wrong order |
| A chord sounds muted | Raise `SETTLE_MS` in the sketch (strum starts before the coils seat), or `KICK` |
| A coil gets too hot | Lower `HOLD`, shorten the hold, check the supply and driver |
| `ERR already 6 coils on` | `RELEASE ALL` first; six at once is the limit by design |
| Anything else | Send the latest file in `logs/` |
