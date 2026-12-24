# DS18B20 batch checker

[`esphome/onewire-checker.yaml`](../esphome/onewire-checker.yaml) is the tool used
to compare a pile of DS18B20 probes against one another and against the L12plus
room reading. It is a standalone ESP8266 checker, not part of the L12plus
template. See [calibration.md](calibration.md) and
[temperature-calibration.md](temperature-calibration.md) for what the readings
were used for.

The L12plus template itself uses the same `search()` + `set_address()` trick for
**three** DS slots on its own node, with slot 0 as the auto-detect slot
(`index: 0`); see [temperature.md](temperature.md), "DS slots on an L12plus
node". This checker is for larger batches and for identifying probes before they
are deployed.

## What it does

- Puts **24** `dallas_temp` sensors (slots `A`…`X`) on one GPIO 1-Wire bus,
  each with `index: 0`…`23`, `resolution: 11`, `update_interval: never`,
  `accuracy_decimals: 2` and `unit_of_measurement: ""`.
- Every **10 s** an `interval:` lambda calls `id(ow_bus).search()` and rebinds
  each slot to address `devs[n]` (or `0` if that index is missing).
- Every **200 ms** a round-robin lambda updates one slot, gated by the
  **Update Interval** number (0.5–120 s, step 0.1, default 0.5 s, restored),
  so all present probes are read in turn without blocking the loop.
- `logger: DEBUG` gives the config dump used to read addresses. Web server on
  port 80, captive portal, restart button, status, uptime, Wi-Fi signal, and
  debug sensors for reset reason, heap free, heap max block, heap fragmentation
  and loop time. A `Resolution` text sensor reports `11-bit`.

## Setting one up

1. Copy `onewire-checker.yaml` into your ESPHome config directory and set a
   unique `name` in `substitutions`. Wi-Fi comes from `!secret wifi_ssid` and
   `!secret wifi_password` in your local `secrets.yaml` (never published). The
   `api:` block has no encryption key; add one locally if you want it. There is
   no OTA password in the published file.
2. Flash the ESP8266 (`board: esp01_1m`, used with a Lolin NodeMCU V3) and open
   its web view or logs.
3. Wire the probes to one bus on **GPIO2**: black = GND, red = VCC (3.3 V), and
   DATA on the remaining wire, with a **4.7 kΩ pull-up from DATA to 3.3 V**.
   Pulling DATA up to GND or swapping wires produces
   `Found no devices!` or `1-wire bus is held low` (DATA stuck low before the
   reset pulse). Those are wiring faults, not a bad resistor.
4. Keep all probes in the **same settled air** — the batch tests used a loose
   cardboard cover to damp drafts, with the pile away from case heat.

## Reading the view and logs

- `[C][gpio.one_wire:094]: 0x... (DS18B20)` lists found devices in
  **enumeration order**. `[C][dallas.temp.sensor:037]: Address: 0x...` shows
  what each slot is bound to. `[W][dallas.temp.sensor:034]: Unable to select an
  address` means an empty slot.
- **Slot letters are index/enumeration order, not addresses.** The 10 s lambda
  binds `index: n` to `devs[n]`, the nth address from `id(ow_bus).search()`.
  Search order follows ROM codes, so an *identical* set on the same bus repeats;
  but adding, removing or even momentarily losing a probe reshuffles every index
  above it. **Assume a probe will get a different letter** if it is unplugged and
  plugged in again for a later run, especially with a different subset.
  **Addresses are stable.** Use the **short ID** — the last 8 hex characters of
  the long address — as the probe's identity, and record every reading against
  that, never against a slot letter. On reconnecting, read
  `[C][gpio.one_wire:094]` and `[C][dallas.temp.sensor:037]: Address:` to
  rebuild the letter-to-short-ID map before using any slot. The offsets in the
  calibration sheet belong to the address, so they survive re-plugging.
- The web view shows `DS18B20 A`…`X` (unknown for empty slots), the
  **Update Interval** control, `Resolution`, and the diagnostics above.
  `Restart` re-enumerates the bus.

## Identifying physical probes

Print one label per short ID, then hold a probe between your fingers and watch
which slot's temperature jumps. Apply the matching short-ID label to that
probe. Keep the bus untouched during this: any unplug/replug can reshuffle the letters
mid-identification. The fast 0.5 s default Update Interval is for exactly
this job; slow it down for long logging runs.

## Calibrating

With all probes in the same settled air, compare each short ID's reading to a
chosen air anchor and record a per-probe offset. Cheap/clone DS18B20s can
disagree by several kelvin, so offsets belong to the address, not to the slot
letter or the node. In the L12plus tests the offsets proved to be **fixed
constants, not gain errors**, over air 18–21 °C and ~24 h; see
[temperature-calibration.md](temperature-calibration.md), "The 24-hour check".
For the SHT40-to-ESP coupling and the choice of anchor, see that document's
setup sections.

One checker config serves any number of boards: the L12plus tests ran two
identical checkers with different `name` values, and only one was kept for
follow-up work.
