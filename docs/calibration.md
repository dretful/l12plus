# Light calibration

`luminance` is the radar's raw **0–255 photodiode byte**, labelled `lx` in
ESPHome for convenience. It is not lux. Do not treat it as lux when setting
thresholds.

The printed case attenuates the reading, so thresholds must be calibrated on
the **in-case scale**, not from an uncovered module's numbers. With the module
pointing at the room, out-of-case artificial light read ~113–137 on the same
byte; in-case readings are far lower.

## Measured so far

| condition | in-case reading |
|---|---|
| all lights off | 1–2 |
| all artificial lights on | 4–6 |
| one light off | 3–5 |
| another off | 1–4 |
| another off | 1–3 |
| last one off | 1–2 |
| moved near a light | up to 26 |

The bands overlap, so a single reading cannot cleanly separate "some lights on"
from "all on" — a short average plus hysteresis is the intended approach.

**Daylight plateau: pending measurement.** Expected to be considerably higher
than artificial light. A full-day calibration window is planned using:

* `sensor.st_00232221_illuminance` (Tempest) for outside light,
* the blind automation schedule (open at dawn + 30m, close at sunset + 22m) for
  whether the office is open,
* the office light switch and office presence (light on only when occupied),
* this node's raw `luminance` as the value to calibrate.

Blind state is taken from the automations, not from the `cover.*` entities,
which are `unknown` on this installation.

## Temperature reference

The SHT40 sits in the heat-isolated chamber; the DS18B20 is a room reference on
a 1 m wire. Their difference is a check on the divider. Note that moving the
DS18B20 close to the case (about 5 cm) makes it read warmer than the SHT40, as
expected from case heat. Take isolation readings with the DS18B20 away from the
case.

Measured before moving it: SHT40 24.23 °C, DS18B20 23.25 °C, ESP chip 51.40 °C.
