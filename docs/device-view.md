# Reading the device web view field by field

Open `http://<node-name>.local/` (or the **Visit** button on the ESPHome Device
Builder card). The version 3 web view has four groups — **Key Data**,
**Supporting**, **Controls**, **Diagnostics** — in that order. Home Assistant's
device page uses the same split: plain entities under Controls/Sensors and
`diagnostic` entities under Diagnostics; there is no Configuration section.

Click any sensor to expand its graph of recent values. Double-click a group
header to expand Controls or Logs to the full screen. The small
"L12plus docs ↗" link pinned bottom-right opens the project README; it comes
from `esphome/addons.js` (see README, "Web view add-on file").

## Key Data

| field | what it is / where it comes from | how to interpret | how to set |
|---|---|---|---|
| Node Name | template text sensor, the `${name}` substitution in the node's stub | the hostname, e.g. `l12plus-f47f44` | fixed at Take control; do not rename here |
| Presence | LD2412 `has_target`, radar data over BLE + UART | on = someone in the radar's field | not settable |
| Moving Target / Still Target | LD2412 binary sensors | finer occupancy detail | not settable |
| luminance | LD2412 `light`, raw 0–255 photodiode byte labelled `lx` | a **band selector**, not lux; see [calibration.md](calibration.md) | not settable |
| Light Level | template text sensor from the word ladder | the readable word (e.g. Gloaming) chosen from `luminance` | ladder lives in the template |
| Room Temperature | SHT40 temperature, corrected by a lambda using `SHT Coupling k` and the ESP chip | **room air**, not the chip and not the raw SHT40; see [temperature-calibration.md](temperature-calibration.md) | set `SHT Coupling k` |
| Relative Humidity | SHT40 humidity, `rh_correction` to the corrected temperature | RH at room temperature; derived, not independent | follows `SHT Coupling k` |
| DS18B20 Temperature | `dallas_temp` slot 0 (auto-detect, `index: 0`) with an `offset` filter from `PR Offset` | external probe, corrected to its own offset; binds to the first device on the bus | set `PR Offset` |
| DS18B20 1 / DS18B20 2 | `dallas_temp` slots 1 and 2, `offset` filters from `DS Offset 1/2` | extra probes, filled automatically by the 10 s rebind; `unknown` when absent | set `DS Offset 1/2` |

Unknown values on a bare board are expected: see the boot hardware check below.
Slots fill themselves when probes are plugged in — see [temperature.md](temperature.md),
"DS slots on an L12plus node", for short IDs and index order.

## Supporting

| field | what it is / where it comes from | how to interpret | how to set |
|---|---|---|---|
| Moving Distance / Still Distance | LD2412 engineering frames | cm to the target | not settable |
| Move Energy / Still Energy | LD2412 engineering frames | relative target energy | not settable |

Engineering frames come from the BLE boot enable writes described in
[ble-boot-enable.md](ble-boot-enable.md); they are lost on radar power loss.

## Controls

| field | what it is / where it comes from | how to interpret | how to set |
|---|---|---|---|
| Log Interval | template number, 1–60 s, default 60 s, restored | rate limit for the `Presence: ... \| Light: ...` log line | slider; click and hold the value for precise entry |
| ESP Reboot | restart button | reboots the node | press |
| PR Offset | template number, −10…10 K, step 0.0625, restored | offset for DS slot 0; `0` = uncorrected | slider; see [temperature-calibration.md](temperature-calibration.md) |
| DS Offset 1 / DS Offset 2 | template numbers, −10…10 K, step 0.0625, restored | offsets for DS slots 1 and 2, per probe | slider |
| SHT Coupling k | template number, 0…0.3, step 0.001, restored | coupling coefficient for this build; `0` = raw SHT40 | slider; see [temperature-calibration.md](temperature-calibration.md) |

All calibration inputs default to 0, so an uncalibrated node passes its raw
readings through until they are set. Their values survive OTA reflashes and
power loss.

## Diagnostics

| field | what it is / where it comes from | how to interpret | how to set |
|---|---|---|---|
| ESP Temperature | ESP32 internal temperature sensor | **chip** temperature (~43–53 °C), not ambient; also the power proxy in the correction | not settable |
| ESP Uptime | uptime sensor | time since boot | not settable |
| RSSI | Wi-Fi signal sensor | dBm | not settable |
| ESP Free Memory | template sensor, internal heap | kB | not settable |
| ESP Reset Reason | debug text sensor | last reset cause, e.g. "Reboot request from esphome.ota" | not settable |
| DS ID 0 / DS ID 1 / DS ID 2 | template text sensors, published from the 10 s rebind | short ID (last 8 hex chars) of the address bound to each DS slot, or `none`; identity survives re-plugging | not settable |
| Online | status binary sensor | API connection state | not settable |
| Red Info Light | binary light on GPIO12 | board LED | toggle |
| BLE Scan | template switch, boots ON | ON = continuous BLE scan (radar connects, ESP hotter); OFF = cool step with no reflash — the ~9–10 K heat lever used to derive k. The tracker declares `continuous: false` so the OFF state holds | toggle |

There is no OTA group in the view: `web_server: ota: false` disables OTA through
the regular web interface. Native OTA from Device Builder (package updates) is
unaffected, and the captive portal keeps its OTA fallback while its access
point is up.

## Logs

- About 70 s after boot, `Hardware check:` and four lines — Radar BLE, Radar
  data, SHT40, DS18B20 — show what the shared config found.
- `[l12] Presence: yes | Light: 13` on a light read, rate-limited by Log
  Interval.
- `[env] Room: 20.1C | RH: 47.7 | DS: 19.8C` on the 60 s temperature poll.
  These are the **corrected** values, the same ones Home Assistant receives.
