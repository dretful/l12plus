# Temperature calibration: ESP -> SHT40 -> DS18B20

The node publishes a **Room Temperature** entity that is *corrected*, not the raw
SHT40 reading. This document records how that correction was derived, what it
assumes, and what is still untested.

## Why a correction is needed

The SHT40 sits in a vented, heat-isolated chamber behind a double-wall divider,
but the Ø5 mm divider cable hole is not yet glued (see [wiring.md](wiring.md)).
ESP-side heat leaks into the chamber, so the SHT40 reads high. Its error is not a
fixed offset: it scales with how hard the ESP is working. The published template
applies a linear correction from the ESP chip temperature, and a per-node offset
to the DS18B20.

## Setup of the measurement

- Prototype node `l12plus-f47f44`, ESP32-C3, upstairs sitting room.
- All DS18B20 probes were in the same air in a cardboard-covered pile next to the
  SHT40 end of the case, up to ~40 mm apart, with the radiator updraft detached.
  Two identical [batch checkers](onewire-checker.md) enumerated them on one bus
  each.
- The workshop probe "temp on wire" (WS, `0xd00000005934e128`) and the consensus
  group were the air anchor. The SHT40 (±0.2 °C by spec) is a practical reference,
  **not** a calibrated/traceable one.
- ESP chip temperature is a power proxy: with roughly constant dissipation,
  ESP − air is proportional to the heat available to leak into the chamber.
- Dissipation was changed at constant air: CPU 80 MHz with BLE scan off (cool),
  BLE scan on (heat), then back to package defaults.

## The coupling coefficient k

If `SHT = (1−k)·air + k·ESP`, then `k = (SHT − air)/(ESP − air)`, and

    air = (SHT − k·ESP) / (1 − k)      ≈ 1.105·SHT − 0.105·ESP

| state (UTC, 20 Dec 2026) | ESP | SHT40 | air | ESP−air | SHT−air | k |
|---|---|---|---|---|---|---|
| original (18:44–18:49) | 53.9 | 23.53 | 20.25 | 33.65 | 3.28 | 0.097 |
| cool, 80 MHz + scan off (19:33) | 43.4 | 22.581 | 20.1875 | 23.21 | 2.393 | 0.103 |
| heated, BLE scan on (19:48) | 52.4 | 23.083 | 20.125 | 32.275 | 2.958 | 0.092 |
| settled, lower air (21:20) | 53.4 | 22.717 | 19.5 | 33.9 | 3.217 | 0.095 |

k is flat within noise across ESP−air = 23–34 K, so a linear fit through the
origin is appropriate; no curvature was detectable over that span. The chamber's
step response lags ~12–15 min, so equilibria, not transients, are the evidence.
Inverting the coupling recovered the anchor air to ±0.2 K using SHT + ESP alone.

## Choosing the air anchor

Seventeen labelled probes on two 1-Wire checkers plus the prototype were
recorded in a sheet (`ds18b20-labels.csv` in this project's working context),
together with 6 h of cooling in which every group moved in lockstep and the
three dissipation steps above. The anchor is the consensus six
(3, I, 2, WS, L, C), with WS as the yardstick.

| family | offset vs anchor air |
|---|---|
| consensus six (3, I, 2, WS, L, C) | ~0 (within ±0.4 K) |
| over-reading pair G / PR | +3.6 / +4.4 K |
| `dc/df` normal family | −3.4 … −5.4 K |

DS18B20 clone scatter applies to every node, so a DS offset cannot be inherited.
No calibrated laboratory reference was used; k is conditional on the anchor
choice, which was a best estimate from many settled readings.

## The PR offset

PR (`0xf5000000dc91b728`) is the node's external DS18B20. Its gap to the anchor
air over 6 h:

| time (UTC) | PR | air | gap |
|---|---|---|---|
| 15:05 | 26.0 | 20.8125 | +5.19 |
| 16:00 | 25.375 | 21.25 | +4.13 |
| 17:20 | 25.0 | 20.9375 | +4.06 |
| 18:40 | 24.5 | 20.25 | +4.25 |
| 19:48 | 24.375 | 20.125 | +4.25 |
| 21:00 | 24.0 | 19.6875 | +4.31 |
| 21:23 | 23.8125 | 19.5 | +4.31 |

After ~16:00 the gap stays +4.06…+4.31 K while air falls 1.75 K (probe
quantisation 0.0625 K): a fixed offset, not a gain error. **−4.375** is used,
matching the sheet. The early +5.19 outlier was the WS radiator-updraft
transient before the pile was covered; PR lagged it.

## Relative humidity

The SHT40 measures RH at the warm chamber temperature. Rescaling to the
corrected temperature (Magnus formula, same vapour pressure) is what
`rh_correction` does: ~38.9% became ~47.7% at ~19.1 °C air.

## The 24-hour check

The correction went live at 23:07 UTC on 20 December, so the record has ~19 h
of corrected data plus the raw hours before it. Hourly means (UTC, 21 December)
from the long-term statistics:

| hour | air (WS) | ESP−air | SHT−WS | DS−WS | G−WS | low `dc/df`−WS |
|---|---|---|---|---|---|---|
| 00:00 | 20.99 | 26.08 | +0.46 | −0.05 | +3.37 | −5.04 |
| 05:00 | 18.15 | 25.70 | +0.33 | +0.19 | +3.65 | −5.16 |
| 17:00 | 18.31 | 26.25 | +0.21 | −0.06 | +3.63 | −5.51 |

Air fell ~21 → ~18 °C with a natural ~3 K re-warm/cool cycle between 00:00 and
08:00; ESP−air settled near 26 K, a fourth dissipation state below the 23–34 K
tested deliberately. Over the 18 corrected hours the corrected SHT sat
**+0.11…+0.46 K** above WS (mean +0.28), with no trend against air temperature
or ESP−air: no gain error, no curvature. Corrected DS sat −0.13…+0.19 K from WS
(mean +0.06), so the −4.375 offset holds at lower air. The other families kept
fixed offsets too — I ≈ −0.36, label 2 ≈ −0.75, label 3 ≈ −0.1…−0.3, consensus
six ~0, G +3.6, `dc/df` low −5.0…−5.5 — so DS offsets are constants, not gain
errors, and the consensus anchor is stable across the excursion. Corrected RH
held ~45–46.6% throughout.

That +0.28 K residual is either a slightly low k (k ≈ 0.105 would close it) or
a genuine air gradient between the chamber and the pile where WS sits. Without
a traceable reference these cannot be separated, so k is left at 0.095 rather
than tuned to the anchor. If a node needs WS-anchored air exactly, both inputs
are live: adjust **SHT Coupling k** or accept the residual as a constant offset.

## What is and is not established

- Established: k flat against dissipation over ESP−air 23–34 K and again near
  26 K; no gain error over air 18–21 °C; PR offset constant over ~3 K of air
  cooling and ~24 h; all DS family offsets fixed, not gain errors. See
  [The 24-hour check](#the-24-hour-check).
- Pending: k after the Ø5 mm divider cable hole is glued. k is a lumped property
  of *this build* (hole, divider, cable mass, venting, cardboard cover, chip
  thermal resistance), so gluing the hole changes it. See
  [calibration.md](calibration.md), "Re-measuring ... is still pending".
- Not claimed: a calibrated/traceable room temperature, or behaviour outside
  air 18–21 °C and ESP−air 23–34 K.

## Setting the values on a node

The template declares two numbers under **Controls**, both `initial_value: 0`
(pass-through) and `restore_value: true`:

| input | default | set to (proto f47f44) | meaning |
|---|---|---|---|
| PR Offset | 0 | −4.375 | offset added to the node's DS18B20 |
| SHT Coupling k | 0 | 0.095 | coupling coefficient for this build |

Corrected values are published over the API, so HA history, statistics,
automations, dashboards and the device web view all see the nett values; the raw
readings are not exposed as separate entities. To recover the raw SHT from the
corrected entity: `raw = (1−k)·corrected + k·ESP`. Setting k = 0 temporarily
restores the raw SHT for a check, with no reflash. A ~+0.3 K residual against
the WS anchor is expected with k = 0.095; see
[The 24-hour check](#the-24-hour-check).

The **BLE Scan** switch (Diagnostics) is the no-flash heat lever: off to cool the
ESP, on to heat it again; it boots ON. Use it with the chamber settled and the
pile at constant air to re-derive k after gluing the hole.

Values live in flash preferences, so they survive OTA reflashes and power loss.
A full erase or a factory USB flash clears them, and renaming an entity in the
package changes its preference key — in either case the value falls back to 0.
