# Security considerations

This is a source-based review of `cae156b66077`, prepared 29 November 2026; it is not a security certification or exhaustive penetration test.

## Trust boundaries

- Serial commands and the HTTP bridge can cause movement on connected hardware.
- Power, current limits, flyback protection, heat and mechanical clearance require physical verification.
- Bridge authentication does not make an unreviewed public hardware endpoint safe.

## Known implementation limits

- The default-branch README explicitly says the final fretboard firmware has not run on a physical board.
- The owner fork's main branch differs from its codex/portfolio-readme branch; branch documentation is not automatically merged.
- Existing numerical test claims should be tied to a specific run.

## Evidence

- [AGAP_Fretboard/AGAP_Fretboard.ino](../AGAP_Fretboard/AGAP_Fretboard.ino) — Five-fret firmware.
- [ChordAI/chord_ai.py](../ChordAI/chord_ai.py) — Standalone chord search.
- [agap.py](../agap.py) — Launch, diagnose and test commands.
- [bridge/agap_bridge.py](../bridge/agap_bridge.py) — Remote bridge.
- [docs/TEST_PLAN.md](../docs/TEST_PLAN.md) — Software and physical verification plan.
- [.github/workflows/ci.yml](../.github/workflows/ci.yml) — Firmware, host and bridge checks.

## Verification still required

Run the standalone solver with python -m unittest test_chord_ai from ChordAI/. Consult docs/TEST_PLAN.md before any physical actuation; simulation is not bench validation.

Record one controlled bench session with firmware revision, wiring, current measurements and stop behavior. Preserve upstream/team attribution.

Do not put credentials, real personal records or internal topology into public issues or demonstration artifacts. Report suspected sensitive-data exposure privately to the maintainers; no dedicated security contact or response SLA is asserted here.
