# Light calibration

## What the reading is

`luminance` is the radar's raw **0–255 photodiode byte**, labelled `lx` in
ESPHome only because the sensor declares `device_class: illuminance`. It is not
lux. The sensor sits inside a printed case, and the case is aimed at the room's
occupants for presence — **not at the window**, sometimes towards it, sometimes
away.

So the byte is a **band selector**, not a light meter. Its job is to pick one of
eleven words. Nothing downstream should depend on the number itself.

## The contract

| band | word |
|---|---|
| the byte falls in a band | the node publishes that band's word |

That is the whole output. The bands below were set from one installed node in
one room; a node in another room, aimed elsewhere, or in a different case will
not produce identical numbers, and does not need to. The words still mean
"bands of light in this room". If your room sits mostly in one band, move the
edges in your own copy — that is a normal edit, not a miscalibration.

Band edges are deliberately coarse. If you gate an automation on them, average
over a minute or two and add hysteresis: a single reading cannot separate two
neighbouring bands.

## Primary day: 13 December 2026

A full day on the deployed node, upstairs sitting room, blinds on automation.
Hours are UTC; "byte" is the mean of recorded readings (min–max).

| window | Tempest lx | byte | |
|---|---|---|---|
| 00:30–08:45 | 0 | 0.5 (0–1) | blinds closed, dark |
| 09:00–10:00 | 6,351 | 77 (40–101) | blind open, cloud and sun |
| 10:00–11:00 | 13,804 | 135 (99–177) | |
| 11:00–12:00 | 15,583 | 186 (148–226) | |
| 12:00–13:00 | 23,894 | 208 (185–255) | clipping at the top |
| 13:00–14:00 | 28,943 | 180 (138–255) | outside peaked, byte fell |
| 14:00–15:00 | 14,894 | 134 (105–244) | |
| 15:00–16:21 | 4,910 | 89 (16–159) | sun off the room |
| 16:21–17:21 | dusk | 0 | |
| 17:21–18:41 | 0 | 17.4 (14–20) | room lights on |

**The three edges**, which are the most useful part of the day:

- **Blind open 08:45:20.43.** Last `0` at that second, then 2, 5, 9, 12, 15, 22
  within 17 s, and 24–28 by 08:47.
- **Daylight gone 16:21:09.** Zero from then until the lamps.
- **Room lights 17:21:37.5.** `0` at that second, `20` three seconds later,
  settling into 14–20.

**The byte follows the light on the sensor, not the sky.** Outside illuminance
peaked in the 13:00 hour (28,943 lx) while the byte *fell* from 208 to 180: the
sun had moved off the window. That is the honest reason the two series only
broadly track — a horizontal outdoor sensor at a weather station, a small patch
of room behind a blind, and no fixed relationship between them.

**Clipping.** 12:56–13:00 read 249–255 (mean 251.6), and 255 again at 13:31:56.
On 13 Dec that was direct winter sun, but a passing bright patch can saturate
the byte on cloudy days too (see the 25–27 Dec sun check below): clipping is a
local-light effect, not a measure of sky brightness. Once at 255 the brightest
conditions are censored, not measured.

## Corroboration: 12 December 2026

Blinds open 08:44:12, close 16:26:52. Eight half-hour bins from 08:30 to 12:30
correlate with outside illuminance: **byte = 0.01338 × lux − 9.8, R² 0.962**,
about 13.4 byte per 1,000 lx.

That fit is evidence the byte tracks daylight. It is **not** a transfer
function, and it does not extrapolate — 13 December shows why:

| outside lx | byte measured | fit predicts |
|---|---|---|
| 4,910 | 89 | 56 |
| 13,804 | 135 | 175 |
| 23,894 | 208 | 310 |
| 28,943 | 180 | 378 |

Low end under-predicts, high end over-predicts by a factor of two. The response
is compressive and clips; do not use the equation to convert anything.

**Excluded data.** At 12:26:33 a `255`, at 12:26:34 a `0`, then fourteen zeros
to 12:27:40, and from 12:30 to 13:04 a plateau at 233–255 with only 85 and 74
events per half hour, then no recorded changes at all. That stretch is unusable
and no cause is asserted. It is why "Blazing" is set from 13 December's
12:56–13:00 run rather than from the 12 December plateau.

## Word ladder

Words are the published interface. Every band below is measured or directly
observed on the installed node.

| word | byte | basis |
|---|---|---|
| Stygian | 0–1 | measured — 13 Dec night, blinds closed, outside 0 lx; dominates every night |
| Rushlight | 2–6 | observed — blind-open ramp; 24 Dec 08:00 mean 2.6, 16:00 mean 6.2 |
| Gloaming | 7–12 | observed — blind-open ramp 08:45:25–29; 25 Dec 09:03–09:07 readings 9 |
| Lamplit | 13–28 | measured — room lights 14–20 both evenings; also 08:45–08:47 |
| Leaden | 29–36 | observed — briefly passed on the morning ramp; 24 Dec 14:58 readings 32–34 |
| Overcast | 37–80 | measured — 59.5 @ 5,056 lx; 13 Dec 09:00 hour 40–101; 24 Dec 09:00 mean 42, 14:00 mean 60; 25 Dec 09:00 mean 68 |
| Hazy | 81–135 | measured — 24 Dec 12:00 mean 133 (82–181), 13:00 mean 115; 25 Dec 09:00 hour max 133 |
| Bright | 136–190 | measured — 25 Dec 10:00 hour mean 144.5 (104–197); 24 Dec 13:00 max 192 |
| Sunny | 191–230 | measured — 25 Dec 12:00–12:10 mean 213.6 (185–233); 25 Dec 11:00 hour mean 197 |
| Glorious | 231–253 | observed — 13 Dec 12:56–13:00 clipping run 249–255; 25 Dec 11:19 253 and 12:07 233 |
| Blazing | 254–255 | measured — 255 at 13:31:56 on 13 Dec (direct winter sun); clipping only |

**Threshold refinement (25 Dec 2026):** the eleven words are unchanged; only the
edges moved. A two-day occupancy check (24–25 Dec, no cardboard cover) showed
sustained daylight concentrated in the middle bytes (~40–200), with the top two
bands reached only by passing bright patches — 24 Dec never exceeded 192, and on
25 Dec just three readings hit 253. So the middle bands were widened, the bright
bands pushed higher and narrowed, and **Blazing** cut to the two clipping values.
Widths now form a bell curve (2, 5, 6, 16, 8, 44, 55, 55, 40, 23, 2). Under these
edges the overcast "Glorious" at byte 221 becomes **Sunny**, and 253 becomes
**Glorious**; only true clipping fires **Blazing**. The top edges are **provisional
until a high-summer comparison**: judge them at the afternoon window when the sun
comes over the room, not at midday. In high summer the rooms are in the shade at
midday, so outside lux peaks while the in-case byte can be low — the 13 Dec
precedent is outside 28,943 lx at 13:00–14:00 while the byte fell 208 → 180 as the
sun moved off the window. The point of the node is to fire the shades when the room
is hot and incoming light will make it hotter, so that summer afternoon is the
condition the top bands have to describe correctly. A one-week winter review comes
first; a high-summer review is still owed.

**Sun check (25–27 Dec 2026):** the first sunny days after the refinement show
that clipping is a **local-patch effect, not a sky-brightness condition**.

| day | sky | peak in-case byte | top word |
|---|---|---|---|
| 25 Dec | cloudy; outside max 24,191 lx (12:00) | **255** at 12:30 | **Blazing** |
| 26 Dec | cloudy; outside mean 5,685 / max 14,111 lx at 14:00, irradiance max 118 | **255** at 14:36 (2 readings) | **Blazing** |
| 27 Dec | sunniest; 24,233 lx and 202 W/m² at 11:00 | **241** at 11:53 | **Glorious** — no Blazing |

So **Blazing** fired on two cloudy days from passing bright patches, and did not
fire on the genuinely sunny day. The 13 Dec basis that tied it to direct winter
sun was one clipping event, not a condition; the 2-wide band still does its job
(clipping only), but the word no longer reliably means "direct sun". For the
shades purpose this is defensible: a bright patch on the sensor is incoming light
that will make a hot room hotter, and on 27 Dec the words climbed Bright → Sunny →
Glorious as the sun reached the room.

Broken cloud also makes the word chatter: 23 changes in 15 min on 27 Dec
(11:45–12:00) and 32 in 30 min on 25 Dec (12:30–13:00). That is acceptable for a
band selector; a future shades automation should use a duration condition rather
than ladder hysteresis. The afternoon sun-over comparison is still owed — on
27 Dec the peak was late morning/midday and the byte fell 170 → 63 → 16 after
12:00 as outside dropped 24k → 6.4k → 1.8k lx.

The low words are pre-electric — rushlight, gloaming, lamplit — because there is
nothing at that end of the scale worth measuring precisely. From `Leaden` up the
words are the ones a forecast would use, and that is deliberate: "bright" against
"sunny" is a distinction weather language already makes, and it is exactly the
line between sun reaching the room and sun filling it.

True twilight (~3.4 lx at the civil-twilight dark limit) is far below this
byte's resolution, so the ladder uses words for what a room feels like, not
meteorological measurements.

## Artificial light

The installed node reads **14–20** with the room lights on — that is 13 December
17:21–18:41 (mean 17.4) and 12 December from 16:28 (up to 23, mean 12.5). Both
evenings land in **Lamplit**.

An earlier bench run with artificial light gave 4–6 with every light on. That
sequence does not describe the installed node, so the ladder is set from the
installed readings and those bench figures are not used. Related: up to 26 when
a source is close, and 113–137 with the same byte out of the case.

## Temperature reference

The SHT40 sits in the heat-isolated chamber; the DS18B20 is on a 1 m wire away
from case heat. Their difference was one of the checks that established the
ESP → SHT40 coupling: see [temperature-calibration.md](temperature-calibration.md)
for the setup, the coefficient k, the choice of air anchor and the per-probe
**DS Offset 0**.

Measured before relocation: SHT40 **24.23 °C**, DS18B20 **23.25 °C**, ESP chip
**51.40 °C**. Moving the DS18B20 to ~5 cm from the case made it read warmer than
the room (DS 27.1 °C vs Room 24.7 °C), as expected from case heat. Take
isolation readings with the DS18B20 away from the case. A 24-hour run with air
18–21 °C found k stable and every DS family offset fixed rather than a gain
error; see [temperature-calibration.md](temperature-calibration.md), "The
24-hour check". The Ø5 mm divider cable hole was glued on 24 Dec 2026 and the
step test repeated: k fell from 0.095 to ~0.065, confirming k is a property of
this build. See [temperature-calibration.md](temperature-calibration.md), "The
glued-build test".

For the batch checker used to compare many DS18B20 probes in one air mass —
24 index-based slots, stable addresses, short IDs and the finger-heating
identification method — see [onewire-checker.md](onewire-checker.md) and
[esphome/onewire-checker.yaml](../esphome/onewire-checker.yaml).
