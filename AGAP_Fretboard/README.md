# AGAP Fretboard — current ten-solenoid build

This is the firmware for the current direct-fretting build: **ten solenoids**
at selected positions on frets 1–3, driven by a Mega 2560 on D8–D17. The
six servo picks then sound the unmuted strings. The older five-fret design in
[`../docs/HARDWARE_SPECS.md`](../docs/HARDWARE_SPECS.md) is historical.
This firmware replaces the earlier 10-button chord-helper build
([`../AGAP_HelperButton`](../AGAP_HelperButton), kept for reference).

```
CHORD C  ->  on-board search  ->  x 3 x 0 x 0  ->  press 1 solenoid
```

**New to this build? Start with [`USER_MANUAL.md`](USER_MANUAL.md)** (flash, check,
power-up one solenoid at a time, tune). Or run `python ../agap.py` from the repo
root for a menu that does the same.

## How it works

- **Chord to fingering, on the board.** `CHORD F#m7` runs the same search as
  [`ChordAI`](../ChordAI/) (a C++ port, `agap_chords.h`) restricted to the ten
  installed positions. The unrestricted search is still available in the
  standalone Python tool.
- **Fingering to solenoids.** Each installed position maps to one channel
  in `agap_fret.h`. Open and muted strings need no solenoid. Unsupported RAW
  and PRESS positions are rejected.
- **At most 6 coils at once.** A fingering has one fret per string. The supply
  is sized for at most six simultaneous coils, and the firmware refuses a seventh (also
  for raw `PRESS`).
- **Kick and hold.** Each coil gets full power for `kickMs` to seat, then
  continues at full drive by default (`HOLD 100`). A lower hold duty remains
  available through `HOLD`. A Timer2 interrupt drives PORT H/B/J. The 60 ms
  kick and actual coil current still need electrical calibration.
- **Strum only what rings.** Muted strings are skipped, without spending a gap.
- **Safety.** `STOP` (serial or panel button) works at any time, even during
  `SEQUENCE` or `CALIB`; a coil releases after 1 s, matching AGAP3.0.ino;
  `SEQUENCE` solves every chord before moving anything.

## Commands (USB serial, 115200)

| Command | What it does |
|---|---|
| `CHORD <name>` | Solve, press, strum (`CHORD Em`, `CHORD F#m7`) |
| `SHOW <name>` | Print the fingering only; moves nothing |
| `RAW <6 frets>` | Press an installed fingering, `x` = muted (`RAW x 3 x 0 x 0`) |
| `PRESS <string 1-6> <available fret 1-3>` | Energise one solenoid (bring-up). String 6 = low E |
| `RELEASE <string> <fret>` / `RELEASE ALL` | Let go |
| `STRUM [D\|U]` | Strum the sounding strings of the current fingering |
| `PROG C G Am F`, `NEXT`, `PREV` | A progression (max 12), stepped by the panel buttons |
| `SEQUENCE C G Am F` | Play chords in turn at `TEMPO` |
| `CALIB <string> <fret> <holdMs> <reps> [gapMs]` | Repeated press test for one installed solenoid (hold 10-1000 ms, 1-100 repeats, gap 0-10000 ms) |
| `PICK`, `PLUCK`, `PICKS` | Pick-arm tuning ([`../docs/TUNING_GUIDE.md`](../docs/TUNING_GUIDE.md)) |
| `KICK`, `HOLD`, `TEMPO`, `SAVE`, `LOAD`, `DEFAULTS` | Timing and saved tuning (EEPROM) |
| `FRETS`, `STATUS`, `VERSION`, `PING`, `STOP`, `HELP` | Info and the stop |

Panel buttons (to GND): A0 strum, A1 next, A2 previous, A3 STOP. Servos on D2-D7
(string 6 first).

Saved EEPROM tuning from the former 30-channel firmware is ignored on first
boot so its old pick angles cannot replace the native defaults. `SAVE` writes
a profile tag for this ten-channel build; later boots can load those values.

## Wiring: ten driver channels

Every solenoid needs its own driver (logic-level MOSFET or relay, with a flyback
diode across the coil) and a supply sized for the actual coils and drivers.
**Never connect a coil to a pin directly.** This map comes from the local
`AGAP3.0.ino` controller; verify every driver input before energising coils.

| Plate (fret) | String 6 (low E) | 5 | 4 | 3 | 2 | 1 (high e) |
|---|---|---|---|---|---|---|
| 1 | ch 8: D16 | ch 9: D17 | — | — | — | — |
| 2 | ch 7: D15 | ch 4: D12 | — | ch 3: D11 | ch 5: D13 | ch 6: D14 |
| 3 | — | ch 1: D9 | — | — | ch 2: D10 | ch 0: D8 |

The PWM writer maps D8–D17 across PORT H/B/J. `python agap.py bringup`
checks each installed position one at a time.

## Tests

```bash
bash tests/run_tests.sh      # needs g++ and Python
```

The tests cover the unrestricted solver parity, sparse channel mapping,
six-coil limit, port splitting, muted-string strumming and bridge. The shared
`agap_logic.h` is a copy of `../AGAP_HelperButton/agap_logic.h`; a test fails if
the two ever differ.

## Status

Compiles for the Mega 2560 and has been flashed to the physical build. A
read-only board check passed; audible chord quality remains unverified. Pin
mapping and pick angles were copied from the local native controller. Full
drive while pressed is now the default, with a one-second coil cutoff; actual
coil current and temperature still require measurement. Sparse search can
mute notes when the ten positions cannot form the full chord.
