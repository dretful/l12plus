# Boot-time engineering mode and radar discovery

## The problem

`HLK-LD2412` modules with firmware `V1.26.25041209` do not auto-enable
engineering mode and ignore the published V1.05 UART commands while in normal
mode, including `0xFF` config-in (no ACK frames). Older `V1.24` modules
self-enable engineering mode; Screek's L12 firmware comments out its
`factory_mode(true)` call for that reason.

Hi-Link's protocol doc states engineering mode is **lost on power loss**, so
something has to re-enable it at every boot.

## The solution in this template

`esp32_ble_tracker` + `ble_client` on the ESP, with the address set at runtime
from the advert — no MAC in the YAML.

1. The `on_ble_advertise` lambda checks each advert:
   * name starts with `HLK-LD2412_` and is 15 characters,
   * the four hex characters in the name suffix parse to the same value as the
     last two bytes of that advert's MAC (`_3258` ↔ `F8:A0:1D:ED:32:58`,
     `_C38A` ↔ `F1:BC:81:5F:C3:8A`),
   * RSSI is stronger than −45 dBm, so the closest module wins,
   * the BLE client address is still unset.

   It then calls `id(ld2412_ble).set_address(addr)`; `auto_connect` connects on
   the following advert. `mac_address: "00:00:00:00:00:00"` in the YAML is a
   schema-required placeholder that is never used.

2. On connect, after a `delay: 2s` (needed because the `on_connect` trigger and
   the `ble_write` nodes are registered in a fixed order on
   `ESP_GATTC_SEARCH_CMPL_EVT`), three frames go to service `FFF0`, char `FFF2`,
   200 ms apart:

```
FD FC FB FA 04 00 FF 00 01 00 04 03 02 01   config-in
FD FC FB FA 04 00 62 00 01 00 04 03 02 01   engineering-on
FD FC FB FA 02 00 FE 00 04 03 02 01         config-out
```

Thereafter engineering frames (`F4 F3 F2 F1 2B 00 01 AA …`) arrive on UART and
the light byte is read from byte 45 by the `ld2412` component.

## Expected side effects

* The ESP holds a BLE connection to the radar. A connected BLE peripheral stops
  advertising, so HLKRadarTool cannot discover this module while the ESP is
  connected. Expected, not a fault.
* `0x0C` (light-sense auxiliary control) was investigated as a cause of
  detection blind periods and reverted. The blind periods were actually caused
  by mounting orientation: the vented base must face the room.
* Engineering mode is lost on power loss; the three writes run at every boot.

## Boot hardware check

70 s after boot (past the first 60 s sensor poll), `on_boot` logs:

```
[I][boot]: Hardware check:
[I][boot]:   Radar BLE: connected
[I][boot]:   Radar data (presence/light): reporting
[I][boot]:   SHT40 (temp/humidity): found
[I][boot]:   DS18B20: found
```

On a bare ESP with no extras, those lines report "not found" — that's the proof
that extras declared unconditionally are safe.

## Logging

`logger: INFO`, no hex dumps. Two lines, each written only when there's been a
read:

* `[l12]` `Presence: yes | Light: 13` on a light read, gated by the `Log
  Interval` number (1–60 s, default 60 s, restored across reboots).
* `[env]` `Room: 24.7C | RH: 38.9 | DS: 27.1C` on the 60 s temperature poll.

The Visit page is `web_server` version 3 with four sorting groups (Key Data,
Supporting, Controls, Diagnostics). Version 3 styling is cosmetic and does not
create a Home Assistant dependency; the interface is served by the ESP itself,
and with an AP-only wifi configuration the assets are embedded in flash.
