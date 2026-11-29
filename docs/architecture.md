# Architecture

Reviewed 29 November 2026 at `cae156b66077`.

A team guitar automation project combining chord search, Arduino firmware, solenoid fretting and servo picking. This repository is a fork of winpyishanhtat/AGAP-3.0.

## Component and data flow

```mermaid
flowchart LR
  U["CLI or phone UI"] --> B["Python bridge or serial controller"]
  B -->|serial| F["Arduino firmware"]
  C["Chord search"] --> F
  F --> D["Driver circuitry"] --> S["Solenoids"]
  F --> P["Servo picks"]
  S --> G["Physical guitar"]
  P --> G
```

- [AGAP_Fretboard/AGAP_Fretboard.ino](../AGAP_Fretboard/AGAP_Fretboard.ino) — Five-fret firmware.
- [ChordAI/chord_ai.py](../ChordAI/chord_ai.py) — Standalone chord search.
- [agap.py](../agap.py) — Launch, diagnose and test commands.
- [bridge/agap_bridge.py](../bridge/agap_bridge.py) — Remote bridge.
- [docs/TEST_PLAN.md](../docs/TEST_PLAN.md) — Software and physical verification plan.
- [.github/workflows/ci.yml](../.github/workflows/ci.yml) — Firmware, host and bridge checks.

## Runtime and dependencies

Arduino C++, Python, pyserial, JavaScript, host-side C++ simulation.

Python dependencies are in requirements.txt. The complete selftest also needs g++, Node and the toolchains used by the existing scripts. Firmware upload requires arduino-cli, the AVR core, Servo library, the actual Mega board and the documented wiring. Do not start bringup or flash merely to review software.

## Boundaries and limitations

- The default-branch README explicitly says the final fretboard firmware has not run on a physical board.
- The owner fork's main branch differs from its codex/portfolio-readme branch; branch documentation is not automatically merged.
- Existing numerical test claims should be tied to a specific run.

See [security](security.md) for trust boundaries and [design decisions](design-decisions.md) for trade-offs.
