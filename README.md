# AGAP — Arduino guitar automation

A team guitar automation project combining chord search, Arduino firmware, solenoid fretting and servo picking. This repository is a fork of winpyishanhtat/AGAP-3.0.

**Status:** Fork or third-party repository. Source reviewed on 29 November 2026 at `cae156b66077`. This status does not imply production readiness.

[Architecture](docs/architecture.md) · [Development log](docs/development-log.md) · [Design decisions](docs/design-decisions.md) · [Security](docs/security.md) · [Earlier project reference](docs/project-reference.md)

## What is implemented

| Location | Responsibility |
|---|---|
| [AGAP_Fretboard/AGAP_Fretboard.ino](AGAP_Fretboard/AGAP_Fretboard.ino) | Five-fret firmware |
| [ChordAI/chord_ai.py](ChordAI/chord_ai.py) | Standalone chord search |
| [agap.py](agap.py) | Launch, diagnose and test commands |
| [bridge/agap_bridge.py](bridge/agap_bridge.py) | Remote bridge |
| [docs/TEST_PLAN.md](docs/TEST_PLAN.md) | Software and physical verification plan |
| [.github/workflows/ci.yml](.github/workflows/ci.yml) | Firmware, host and bridge checks |

**Stack:** Arduino C++, Python, pyserial, JavaScript, host-side C++ simulation.

## Setup and run

Commands below start in the repository root unless an explicit directory change is shown.

Python dependencies are in requirements.txt. The complete selftest also needs g++, Node and the toolchains used by the existing scripts. Firmware upload requires arduino-cli, the AVR core, Servo library, the actual Mega board and the documented wiring. Do not start bringup or flash merely to review software.

```powershell
python -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements.txt
.\.venv\Scripts\python agap.py selftest
# Optional software-only demonstration, requiring g++:
.\.venv\Scripts\python agap.py demo
```

## Verification

Run the standalone solver with python -m unittest test_chord_ai from ChordAI/. Consult docs/TEST_PLAN.md before any physical actuation; simulation is not bench validation.

Audit run: 26 ChordAI tests passed. The full firmware/toolchain suite and physical board were not tested.

## Known limitations

- The default-branch README explicitly says the final fretboard firmware has not run on a physical board.
- The owner fork's main branch differs from its codex/portfolio-readme branch; branch documentation is not automatically merged.
- Existing numerical test claims should be tied to a specific run.

## Proposed next step

Record one controlled bench session with firmware revision, wiring, current measurements and stop behavior. Preserve upstream/team attribution.

## License

No project license file is present at the repository root in this snapshot. No new license has been selected; retain all existing third-party notices.

## Team and upstream

This is a fork of [winpyishanhtat/AGAP-3.0](https://github.com/winpyishanhtat/AGAP-3.0). The owner reports that teammates originated the idea and that, with their support, he built most of the hardware/electronics and wrote most of the code. This is owner-provided attribution, not a percentage inferred from Git history.

## Existing demonstration material

- [Bridge guide and demonstration references](bridge/README.md) — retained artifact; not a fresh audit result.
