# AGAP — Arduino Guitar Auto Player (Arduino Mega 2560)

A robot that plays a real guitar. **New here? Read [`docs/SYSTEM_FLOW.md`](docs/SYSTEM_FLOW.md)** for a plain-words overview and the system flow.

**The current build fingers chords directly:** ten installed solenoids on frets 1–3, with Mega driver inputs D8–D17 and six servo picks on D2–D7. The on-board search only uses installed positions. Firmware and wiring: [`AGAP_Fretboard/`](AGAP_Fretboard/). The older 30-solenoid plan remains in the historical design docs.


**Testing:** `python agap.py selftest` runs every automated test, including the real sketches on a simulated Arduino. What that covers, the bugs it found, and the ordered bench-test checklist for the real robot are in [`docs/TEST_PLAN.md`](docs/TEST_PLAN.md).

**No board yet?** `python agap.py demo` builds the real firmware logic for your PC and starts the phone page on it, so you can click through the whole thing (needs `g++`; add `--http-port 8777` if 8080 is taken).

## Quick start (first time with the real board)

```
pip install -r requirements.txt     # just pyserial
python agap.py                      # menu  (on Windows: double-click agap.bat)
```

| Step | Menu item / command | What it does |
|---|---|---|
| 1 | `python agap.py flash` | Compile and upload the firmware to the Mega |
| 2 | `python agap.py doctor` | Read-only check of the connection. Says what is wrong and how to fix it. Never moves anything |
| 3 | `python agap.py bringup` | Guided first power-up: one pick arm / one solenoid at a time, you confirm each, and results are saved |
| 4 | `python agap.py console` | Type `chord Em`, `seq C G Am F`, `stop`; replies shown live. Ctrl+C sends STOP |
| 5 | `docs/TUNING_GUIDE.md` | Tune kick, hold and the pick angles, then `save` |

Every session is recorded in `logs/` (what was sent, what the board said). If
something misbehaves, that transcript is the first thing to look at.
`python agap.py selftest` runs every test on your computer. Wiring and the
power-up order are in [`AGAP_Fretboard/USER_MANUAL.md`](AGAP_Fretboard/USER_MANUAL.md).

- **[`tools/agap_control.cpp`](tools/agap_control.cpp) — the C++ command-line tool** (Windows, Linux, macOS, Raspberry Pi): `agap_control --port COM5 chord Bm` sends the chord and draws the fingering the board answered; strict argument checks; `--helper` for the earlier firmware. 212 unit checks + 15 end-to-end tests against the real firmware logic.
- **[`AGAP_Fretboard/`](AGAP_Fretboard/) — current build (ten solenoids, frets 1–3).** Sparse on-board chord search, D8–D17 drivers, a six-coil limit, six servo picks and saved tuning. Compiles for the Mega and has passed a read-only check on this board; audible chord quality still needs bench testing.
- **[`AGAP_HelperButton/`](AGAP_HelperButton/) — earlier design, kept for reference.** 10 solenoids press the buttons of a purchased chord helper. The part list for the final design no longer includes the helper.
- **[`AGAP_Mega/`](AGAP_Mega/) — first design, kept for reference.** 18 solenoids on frets 1–3 with an on-board chord search.
- **[`ChordAI/`](ChordAI/) — the "AI search engine software", standalone.** A plain-Python port of the barre-to-open chord search, with no robot/hardware needed at all — the original spec's requirement that the chord simplifier work on its own as a practice tool. Also does the reverse: name the chord from a fretted shape, then simplify it. 21 passing tests.
- **[`bridge/`](bridge/) — remote control (fretboard and earlier helper modes).** A token-protected HTTP bridge with **AGAP Stage**, a phone page that draws the board's fingering. Try it without hardware using `python agap.py demo`. The calibrated sketch has been flashed to a Mega and one low E press/pluck returned firmware acknowledgments; physical note quality still needs the operator's check.
- **Calibration page:** open `/calibrate` on the bridge to control each installed solenoid and pick, adjust kick/hold and pick angles, and run a written timed sequence. The bridge validates each step and STOP cancels playback.

All three sketches compile clean against `arduino:avr:mega` (checked by `arduino-cli`, also in CI).

## Original 18-solenoid proposal: Arduino feasibility (historical)

| Feature (from the project sheet) | Uno | Mega 2560 | How the sketch does it |
|---|---|---|---|
| 18 solenoids (6 strings × frets 1–3) | ✗ only 20 I/O pins in total | ✓ | D22–D29, D30–D37, D48–D49 via MOSFETs |
| 6 servos for plucking/strumming | ✗ not enough pins left | ✓ | D2–D7, `Servo` lib (Timer5) |
| Kick-and-hold PWM on all 18 coils | ✗ 6 PWM pins | ✓ | Timer2 ISR: 100 % kick, then ~30 % hold, at 7.8 kHz |
| AI constraint search + cost function (barre → open) | ⚠ only 2 KB RAM | ✓ | Branch-and-bound DFS, finishes in a few ms |
| Search engine usable without the robot | — | ✓ | `SHOW <chord>` on the board, or [`ChordAI/chord_ai.py`](ChordAI/chord_ai.py) on any PC with just Python |
| Assistive mode (button / screen) | ⚠ | ✓ | A0–A4 buttons, Nextion on Serial2, phone over HC-05 on Serial1 |
| Teaching mode (slow, repeated finger placement) | ⚠ | ✓ | Places one finger per beat, plays an arpeggio, then strums 4 times |
| Real guitar sound, no guitar modification | ✓ | ✓ | Mechanical (cradle), so the board choice doesn't matter |

An Uno would need 2× PCA9685 or shift registers, and it has only one UART, which the PC and Bluetooth would have to share. Use the **Mega 2560**.

## Hardware notes
- **Solenoid drivers:** for each coil, a logic-level MOSFET (IRLZ44N or IRLB8721), a 220 Ω gate resistor, a 10 k pull-down and a fast flyback diode (SS34 or 1N5819) across the coil. Don't use a ULN2803 if a kick draws more than 0.5 A.
- **Power:** use a 12 V supply for the solenoids, sized for 6 kicks at once. Kicks are staggered by 4 ms. Power the servos from a separate 5–6 V, ≥3 A buck converter. Connect all grounds together.
- **Don't use `tone()` or `analogWrite` on pins 9/10.** The solenoid PWM uses Timer2.

## Serial commands (USB 115200, Bluetooth/Nextion 9600)
```
SHOW Bm          -> Bm -> x 2 0 x 0 2   (installed-position voicing only)
CHORD F#m7       press + strum
RAW x 3 x 0 x 0  explicit installed frets 6th..1st
PROG C G Am F    load progression
MODE TEACH | MODE ASSIST, NEXT, PREV, STRUM [D|U], STOP, STATUS
TEMPO 40, HOLD 30, KICK 40, PLUCK 1-6 (calibration)
```
