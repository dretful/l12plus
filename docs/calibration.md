# Light calibration

`luminance` is the radar's raw **0–255 photodiode byte**, labelled `lx` in
ESPHome for convenience. It is not lux. The device sits indoors pointing in an
arbitrary direction, behind a printed case, so the useful output is a **word
ladder on the in-case scale**, not a lux conversion.

Calibration data: **12 December 2026, 06:00–14:30 UTC**. Labels:
`sensor.st_00232221_illuminance` (Tempest, outside), the blind automations, and
this node's raw `luminance`. Blinds open at sunrise + 30m = **08:44:12**, close
at sunset + 21m50s = **16:26:52**; the `cover.*` entities are `unknown` on this
installation so the automations are the source of truth. The office light and
office presence belong to a different room (office), not this node's upstairs
sitting room, so they are timing markers only, not direct labels.

## Measured window

30-minute means, UTC. "In-case" is the raw byte (mean, min–max).

| window | Tempest lx mean | in-case byte | blinds |
|---|---|---|---|
| 06:00–08:30 | 369 (2 → 1,376) | 0.5 (0–2) | closed |
| 08:30–09:00 | 2,182 | 13.1 (0–28) | opens 08:44:12 |
| 09:00–09:30 | 5,056 | 59.5 (18–83) | open |
| 09:30–10:00 | 3,638 | 37.3 (22–77) | open |
| 10:00–10:30 | 6,148 | 76.9 (19–157) | open |
| 10:30–11:00 | 10,457 | 122.0 (66–172) | open |
| 11:00–11:30 | 10,874 | 129.4 (97–180) | open |
| 11:30–12:00 | 12,126 | 146.8 (100–184) | open |
| 12:00–12:30 | 9,406 | 138.0 (0–255, glitch) | open |
| 12:30–13:00 | 7,883 | 240.5 (233–255) | open |
| 13:00–13:30 | 7,834 | 246.4 (233–255) | open |
| 13:30–14:00 | 12,138 | no state changes | open |
| 14:00–14:30 | 10,058 | no state changes | open |

**Blind-open signature:** the last `0` is at **08:44:15.09**, 3 s after the
automation fires; the byte then runs 20–28. Blind attenuation is real: outside
reached 1,376 lx by 08:29 while the case read 0–1. Current state at 14:48 was
103.0.

**Clean fit** (08:30–12:30, eight bins): `byte = 0.01338 × Tempest_lux − 9.8`,
**R² 0.962**, ≈13.4 byte per 1,000 lx. This is a correlation between outside
horizontal illuminance and an in-case byte in a different room — evidence that
the byte tracks daylight, not a photometric calibration.

**Discontinuity, do not fit:** at 12:26:33 a `255`, at 12:26:34 a `0`, then 14
zeros to 12:27:40; after that only 85 and 74 events per half-hour at 233–255,
then no recorded changes from 13:04:07 to 14:30. The post-12:26 plateau is
unusable as a transfer curve; no cause is asserted.

Formal note: true twilight (~3.4 lx at the civil-twilight dark limit) is **below
this byte's resolution**. The ladder below uses indoor words, not meteorological
ones.

## Word ladder

| word | in-case byte | basis |
|---|---|---|
| Dark / night | 0–1 | **measured** — blinds closed 06:00–08:30, outside up to 1,376 lx |
| Lamp-lit | 2–6 | **measured** — artificial-light ladder below |
| Deep gloom | 7–12 | proposed (interpolated gap) |
| Gloom | 13–28 | **measured** — first 30 min after blind-open at 08:44:12, 2,182 lx outside |
| Dull / heavy overcast | 29–36 | proposed (interpolated gap) |
| Overcast daylight | 37–60 | **measured** — 37.3 @ 3,638 lx; 59.5 @ 5,056 lx |
| Bright overcast | 61–100 | **measured** — 76.9 @ 6,148 lx |
| Full daylight | 101–150 | **measured** — 122 @ 10,457; 129 @ 10,874; 147 @ 12,126; 138 @ 9,406 lx |
| Sunlit / very bright | 151–200 | proposed (only transient peaks 157–184 seen) |
| Glare / near-saturation | 201–232 | proposed (no clean samples) |
| Saturated / "bright sun" | 233–255 | **measured** — 12:30 onward; 255 held 13:04→14:30 |

The four "proposed" rungs are interpolated from the fit and the word ladder,
**not measurements**. Rungs from "Sunlit" upward are qualitative only because of
the 12:26 discontinuity. Use short averages plus hysteresis when turning these
into decisions; a single reading cannot separate overlapping bands.

## Artificial light

In-case ladder with artificial light (no daylight): all lights on 4–6; one off
3–5; another off 1–4; another off 1–3; last off 1–2; up to 26 when moved near a
light. The bands overlap. Out-of-case artificial light read ~113–137 on the same
byte.

## Temperature reference

The SHT40 sits in the heat-isolated chamber; the DS18B20 is a room reference on
a 1 m wire. Their difference is a check on the divider.

Measured before relocation: SHT40 **24.23 °C**, DS18B20 **23.25 °C**, ESP chip
**51.40 °C**. Moving the DS18B20 to ~5 cm from the case made it read warmer than
the room (DS 27.1 °C vs Room 24.7 °C), as expected from case heat. Take
isolation readings with the DS18B20 away from the case. Re-measuring after the
Ø5 mm divider cable hole is glued is still pending.
