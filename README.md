# L12plus

A small, locally-built room sensor node: a `CORE-ESP32-C3 A12` board with a Hi-Link `HLK-LD2412` 24 GHz mmWave presence radar, plus an SHT40 temperature/humidity board and an optional DS18B20. It runs ESPHome and talks to Home Assistant over the native API — no cloud, no broker, no account.

The configuration is the unusual part. There is no YAML file per node: one
[shared template](esphome/l12plus.yaml) is published here, and each node's card
in ESPHome Device Builder is only a few lines pointing at it. You take control
of a board once, keep the name `L12plus`, and a change to that one template
reaches every node on its next install — no copying config between devices, no
typing per-node settings by hand. That is why the instructions below are strict
about names: the benefit only holds while every node looks the same. See
[Strengths of the generic design](#strengths-of-the-generic-design) and
[Updating every node from the template](#updating-every-node-from-the-template).

Author: Tony Goodwin — <https://github.com/dretful>

## Read this first

This is a **prescriptive build guide**, not a menu of options. Follow it in order
and use the exact labels shown. There are only two things you type: `L12plus`
in **Device name** on the first card, and clearing the pre-filled **Friendly
name (optional)** box when you take control of each node. Everything else is
click-through.

Why so strict: one published [template](esphome/l12plus.yaml) drives every node.
Keeping the same `L12plus` name everywhere gives every node the same entity names
and IDs, so an automation or dashboard written for one works on all of them, and
one edit to the template reaches every node on its next install. A different
name on one node gives that node different entity IDs and breaks that sameness.
Nothing breaks physically and the node still works.

If you only ever build one node, you can ignore the naming rules — the template
still works. The two places the rules are enforced are the **Take control**
dialog and Home Assistant's **Name and assign** dialog, both in
[Bringing up a node](#bringing-up-a-node).

## What it is for

The node reports **presence, distance and motion energy** from the radar, **room temperature and humidity** from the SHT40, a **second temperature reference** from the DS18B20, and a **0–255 light value** from the radar's own photodiode. One cheap board replaces several separate sensors.

The intention is to use those signals, in Home Assistant and in principle:

| signal | planned use |
|---|---|
| Presence | occupancy, away detection, heating demand |
| Light (0–255, in-case scale) | blind policy — summer shade, winter solar gain, close-when-away-and-dark, glare control |
| Room temperature / humidity | overheating detection, A/C cooling logic |
| Outside delta-T, sun/cloud | additional overheating inputs |
| DS18B20 | room reference and calibration check |

Those automations are **not part of this repo**. The covers and the A/C are separate work in progress.

## Why it might be useful

**Chip heat is not room temperature.** The ESP runs at ~51 °C while the room is ~20 °C. A plain "ESP Temperature" entity is useless as an ambient reading. The printed case has a vented, double-wall divider that puts the SHT40 in its own heat-isolated chamber. On the prototype the raw SHT40 still read about 3 K high because ESP-side heat leaks into that chamber: SHT40 **24.23 °C**, DS18B20 on the floor **23.25 °C**, ESP chip **51.40 °C**. The chamber is the right place for the sensor; the published template's correction is what makes its **Room Temperature** label true — it removes that coupling using the ESP chip temperature. See [docs/temperature-calibration.md](docs/temperature-calibration.md).

**Presence needs to be trustworthy.** mmWave detects a stationary person, unlike a PIR. Combined with temperature and light, that's enough to decide whether a room is occupied, whether it's overheating, and whether the sun is doing the heating.

**The new radar firmware hides its light sensor.** `HLK-LD2412` modules with firmware `V1.26.25041209` don't auto-enable engineering mode and ignore the published UART commands; older `V1.24` modules do. The ESP therefore connects to the radar over BLE at each boot, sends three configuration frames, and thereafter reads the light byte from the engineering frames on UART. No phone app visit needed. See [docs/ble-boot-enable.md](docs/ble-boot-enable.md). Note this means the ESP holds a BLE connection to the radar, so the radar stops advertising and HLKRadarTool can't discover it — expected, not a fault.

## Strengths of the generic design

**The point:** you can build several of these nodes and never edit a YAML file
for any individual one. The [template](esphome/l12plus.yaml) is published once;
each node's card in ESPHome Device Builder is a few lines that point at it.
This is a different way of working, and the strict naming rules are what keep
it working across many nodes.

- **One file to look after.** Change the template on GitHub once. The next time
  you install any node, ESPHome reads the new template. No per-node edits, no
  copying YAML between devices.
- **No addresses to hunt down.** The ESP finds its own radar at boot from the
  nearby `HLK-LD2412_*` Bluetooth name and picks the closest; a single DS18B20
  needs no serial number typed into the config. Solder the wires and switch it
  on.
- **Naming stays predictable.** Leave **Friendly name (optional)** blank when
  taking control: every node keeps the `L12plus` name and its hostname gets a
  short suffix from its own MAC. You choose the room (Area) in Home Assistant.
- **Missing parts don't stop it.** SHT40 and DS18B20 are declared for every
  node, so a board built without them still boots — those entities just show as
  unknown. The boot hardware check makes that obvious.
- **You can see what's there.** About 70 seconds after boot the log prints a
  hardware check saying whether the radar, SHT40 and DS18B20 were found, so a
  bad solder joint shows up straight away.
- **One place to undo a mistake.** If a change to the template goes wrong, you
  fix that one published file rather than hunting through copies on each device.

## Hardware

| part | notes |
|---|---|
| `CORE-ESP32-C3 A12` (Classic style) | ESPHome compiles with the `lolin_c3_mini` **board profile**; that is a firmware target for the ESP32-C3, **not** the board you buy and not a Lolin C3 Mini |
| `HLK-LD2412` | 24 GHz, UART 115200 8N1 |
| SHT40 bare board | 13 × 10 mm, I²C `0x44`, pads VIN/GND/SCL/SDA |
| DS18B20 | optional, on a 1 m wire |
| 4.7 kΩ resistor | one per ESP, from GPIO3 to 3V3 |

Buying sources (AliExpress, as used for this build):

| part | link |
|---|---|
| `HLK-LD2412` radar module | <https://www.aliexpress.com/item/1005007035454502.html> |
| `CORE-ESP32-C3 A12` board | <https://www.aliexpress.com/item/1005012943779543.html> |
| SHT40 board | <https://www.aliexpress.com/item/1005004721250216.html> |
| DS18B20 waterproof probe, 1 m | <https://www.aliexpress.com/item/1005008024174225.html> |

| LD2412 radar | CORE-ESP32-C3 A12 | SHT40 | DS18B20 |
|---|---|---|---|
| <img src="images/ld2412.jpg" width="180" alt="HLK-LD2412 radar module"> | <img src="images/esp32-c3-a12.jpg" width="180" alt="CORE-ESP32-C3 A12 board"> | <img src="images/sht40.jpg" width="180" alt="SHT40 board"> | <img src="images/ds18b20.jpg" width="180" alt="DS18B20 waterproof probes"> |

**Picking the right option.** The radar and ESP listings are multi-option listings, and the wrong SKU will not work with this template.

* **Radar:** pick the bare **`HLK-LD2412`** module (24 G, 9 m, GPIO/UART), not `LD2410` / `LD2410S`, a test kit, or a CH340 adapter bundle. The built-in ESPHome `ld2412` component talks 115200 8N1 on GPIO11/GPIO7. The listing also mixes `1pc` and `20pcs` quantities. Current LD2412 units **are** the improved "S" hardware: sellers mix `LD2412` and `LD2412S` silkscreens, the firmware is universal, and the `-S` marking is not a different device. **Check the silkscreen on arrival** — the variant shipped is not always the option ordered.
* **ESP:** pick the **Classic** style, i.e. `CORE-ESP32-C3 A12` with the `CH343P` USB-serial bridge (serial port chip: yes, IDE debugging supported, 4 MB flash, ESP32-C3 at 160 MHz). The alternative styles on the same listing lack that bridge, so there is no USB serial port for the first flash. Avoid CH340 bundles. **This is not a "mini" board** — `lolin_c3_mini` in the YAML is only the ESPHome compile profile.
* **SHT40:** bare purple 13 × 10 mm board with `VIN/GND/SCL/SDA` pads; nothing to choose wrong.
* **DS18B20:** waterproof probe on a **1 m** wire; the same listing offers 1/2/3/5/10 m and 1/10 pcs.

Even with the right option selected, check what actually arrives.

Upstream hardware documentation: <https://docs.screek.io/l12>, <https://screek.io/l12>, <https://github.com/screekworkshop/screek-human-sensor>.

### Wiring

See [docs/wiring.md](docs/wiring.md). Short version:

| | pin |
|---|---|
| SHT40 VIN / GND | 3V3 / GND |
| SHT40 SCL / SDA | GPIO4 / GPIO5 |
| DS18B20 VDD / GND | 3V3 / GND |
| DS18B20 DQ | GPIO3, with 4.7 kΩ pull-up to 3V3 |
| Radar UART TX / RX | GPIO11 / GPIO7 |

With a single DS18B20 you do **not** need its ROM address in advance — the one-wire hub scans at boot and prints the address in the log.

### Case and mounting

Stand the case on its **short side with the vented base facing the room**. The base is that face (6 holes; the lid has 10), because the LD2412 is mounted upside down beneath the ESP32. That face is where both the radar antenna and the photodiode look; getting it wrong makes light and presence readings useless. The different vent patterns tell you which way is which.

Print settings: 0.4 mm nozzle, 0.20 mm layer, 0.42–0.45 mm line width, 3–4 perimeters, no supports. The two print-oriented STLs are `cad/L12plus_base.stl` and `cad/L12plus_lid.stl`; see [cad/README.md](cad/README.md) for dimensions and vent patterns.

### Build photos

| | |
|---|---|
| <img src="images/case-face-6-holes.jpg" width="360" alt="Base with six vent holes"><br>Outside of the **base** — the face — with six round vent holes, not a simple grid; the ruler shows the long edge at ~77.5 mm. | <img src="images/case-base-usb.jpg" width="360" alt="Lid with USB lead"><br>Outside of the **lid**, with its two-column vent grid and the USB lead. |
| <img src="images/case-internals.jpg" width="360" alt="Open case internals"><br>Inside: the double-wall divider, SHT40 in its heat-isolated chamber, ESP32-C3 and LD2412. | <img src="images/case-lid-vents.jpg" width="360" alt="Lid vent grid"><br>The **lid** again, showing its vent grid — a different pattern from the base. |
| <img src="images/case-jlc3dp-assembled.jpg" width="360" alt="JLC3DP printed case assembled"><br>JLC3DP-printed case made up: ESP32-C3 held on the eight raised clips, double-wall divider, SHT40 in its heat-isolated chamber. | |

## One template for all nodes

[`esphome/l12plus.yaml`](esphome/l12plus.yaml) is the shared body — the same pins, radar component, BLE provisioning, sensor set, logging and controls for every node. Nothing in it is node-specific.

- `name: l12plus` and `friendly_name: L12plus` are the defaults; `name_add_mac_suffix: true` gives a manually flashed device a unique hostname from its own MAC.
- `project` and `dashboard_import` are set, so the ESPHome Device Builder offers **Take control** for a discovered board. With `import_full_config: false`, taking control writes a **small stub** containing a `packages:` line pointing at `github://dretful/l12plus/esphome/l12plus.yaml@main` plus the local Wi-Fi secrets. The body stays in the repo.
- **All nodes managed this way follow the template.** Every compile or validate reads the package from `@main`. No per-node YAML edits beyond that one `packages:` entry, no `use_address` line.
- Remote packages cannot contain `!secret` lookups. Wi-Fi credentials are supplied by the stub from local `secrets.yaml`.
- Extras (SHT40, DS18B20) are declared unconditionally. A node built without them just shows those entities as `unknown`; the basic presence/light node still works.
- First flash is over USB; later updates are OTA.

The stub **Take control** writes uses a single-line `github://` entry for
`packages:`. Use this four-line form instead; it is the only form that carries
`refresh: always`:

```yaml
substitutions:
  name: <discovered-node-name>
packages:
  dretful.l12plus:
    url: https://github.com/dretful/l12plus.git
    files: [esphome/l12plus.yaml]
    ref: main
    refresh: always
esphome:
  name: ${name}
  name_add_mac_suffix: false
wifi:
  ssid: !secret wifi_ssid
  password: !secret wifi_password
```

### Bringing up a node

The `github://dretful/l12plus/esphome/l12plus.yaml@main` URL must resolve — this
repo is public, so no publishing step is needed here. If you fork it, update
`package_import_url` in the template to your own URL.

Every new board needs one USB flash; after that its updates go over Wi-Fi.

How long: on a fresh ESPHome Device Builder, the very first compile also has to
download the ESP-IDF framework, toolchain and all components — allow 10–20
extra minutes. On a Builder that already has that cache, the **first build of
each new node's config** still has to compile the whole firmware (about 1,265
build steps, roughly 14 minutes) before the flash, which itself takes only
15–20 seconds over the network or USB. Once a node has been built once, a later
install of that same node takes only a few minutes.

**Before you start:** the local `secrets.yaml` in ESPHome Device Builder must
contain `wifi_ssid` and `wifi_password`. The stub that **Take control** writes
references both with `!secret`, so a compile fails without them. Never publish
this file:

```yaml
wifi_ssid: ...
wifi_password: ...
```

#### First node only (no `L12plus` card yet)

1. **Create device** → **Create new project**.
2. In `Search boards…` type `WEMOS LOLIN C3 Mini` (board id `lolin_c3_mini`)
   and click **Select** on that card. Do **NOT** pick any other board.
3. On **Set up your ESPHome board**, type `L12plus` into **Device name**. Do
   **NOT** leave it empty or use "e.g. WEMOS LOLIN C3 Mini" — that is only a
   placeholder. Do **NOT** put the room in the name; set the room later as an
   Area in Home Assistant. Leave the **Hostname: ...** line as derived; do
   **NOT** open it and type a custom hostname — that name becomes the YAML file
   on disk.
4. Click **Finish setup**. This only creates a config file; it does not flash
   the board.
5. **EDIT** that file, delete everything in it and paste the
   [template](esphome/l12plus.yaml), then click **Save YAML**.
6. **INSTALL** → **Plug into your Home Assistant server** → pick the serial
   port (for example `/dev/ttyACM2`). The board boots as `l12plus-<MAC>`.

   The `l12plus.yaml` card stays in the grid showing **No status**, and its
   editor warns that `name_add_mac_suffix` is set. That's expected: this card
   is the USB flash source, not a node card.

7. Continue with **Steps for every board** below.

#### Adding another node (you have the `L12plus` card)

Do **NOT** run **Create device** again, or that node ends up with two cards.

1. Plug the new board into a USB port on the machine running ESPHome Device
   Builder (it appears as a serial port).
2. On the `L12plus` card: **INSTALL** → **Plug into your Home Assistant
   server** → pick that board's port. The board boots as `l12plus-<MAC>`.
3. Continue with **Steps for every board** below.

#### Steps for every board

- **a. Give the board your Wi-Fi.** The template does not contain your Wi-Fi
  name and password, so after about a minute the board starts its own small
  Wi-Fi network called `L12plus Fallback`. On a phone or laptop, connect to
  that network; a setup page opens automatically (if not, open
  `http://192.168.4.1/` in a browser). Enter your usual Wi-Fi network name
  and password there and save. The board restarts and joins your normal Wi-Fi.
  **How to tell it worked:** `L12plus Fallback` disappears from your Wi-Fi list,
  the new `l12plus-<its MAC>` shows in the **Discovered** banner (step b), and
  the serial **LOGS** show `wifi: Connected` followed by `wifi cleared Warning
  flag`.

- **b. Take control of the new board.** Back in ESPHome Device Builder, the
  **Discovered** banner lists every board on your network that has not been
  taken control of (for example `L12plus f47f44` and `L12plus f60638`). Click
  **Take control** on the new one.

  The **Take control** dialog shows the **Configuration source** (the
  `github://dretful/l12plus/esphome/l12plus.yaml@main` URL), a **Friendly name
  (optional)** box **already filled in** with something like `L12plus f60638`,
  a **Hostname** of `l12plus-f60638`, and **Enable encryption** ticked.
  **You MUST CLEAR the "Friendly name (optional)" box so it is BLANK.** The
  box is pre-filled; leaving it alone is not enough. Keeping a name there adds
  a `friendly_name:` line to the stub that overrides the template's `L12plus`,
  so Home Assistant gives this node different device and entity names from
  every other node. Leave **Hostname** and **Enable encryption** as they are,
  then click **Take control**.

  ESPHome Device Builder creates a new L12plus card (`l12plus-f60638.yaml`),
  which shows **Online**, with its own Visit page. On a bare board the Visit
  page shows **NA** for the sensor values and an empty Debug Log — that's
  expected. Click **EDIT** on that card: you'll see a short file holding the
  device name, the `packages:` entry pointing at the template on GitHub, the
  API encryption key, and your Wi-Fi details from `secrets.yaml`. The full
  template is not copied into the card.

  Replace the single-line `packages:` entry with the four-line form in
  [One template for all nodes](#one-template-for-all-nodes), then click
  **Save YAML**. Change nothing else in the file, and do not touch the card's
  name.

- **c. Install from the L12plus card.** Click **Install** — either the install
  icon on the card or the **Install** button in the editor — and choose
  **On the network** ("Compile and upload over the network"). Use
  the network option here: a USB install overwrites Wi-Fi details entered
  through the captive portal, and no cable is needed now. The first build
  reads the template from GitHub, then sends the firmware over Wi-Fi. When it
  finishes, click **LOGS** on the card. About 70 seconds after the board
  restarts you'll see "Hardware check:" and four lines — Radar BLE, Radar
  data, SHT40, DS18B20. For example, on a board with no radar or sensors attached, all four say
  "not found" / "not reporting". That is expected: the shared config still
  boots, and the missing parts just show as unknown in Home Assistant.

- **d. DO NOT change the name in Home Assistant, but set the area if you like**
  (optional). In **Settings → Devices & services**, the new node appears under
  **Discovered** as `L12plus (l12plus-f60638)`. Click **Add**, then the **Name
  and assign** dialog opens.

  **The rule:** leave **Device name** as `L12plus`. Set the **Area** to the room
  if you want to (for example "Upstairs sitting room"). The reason for the name
  rule is in [Read this first](#read-this-first); with one node you can ignore
  it.

  If you changed nothing the button says **Skip and finish**; if you set an
  Area it says **Finish**. Click it to complete.

  Changing the **Area** later is harmless — a Home Assistant setting only.
  Changing the **Device name** later does not touch the firmware, but Home
  Assistant does not rewrite the entity IDs it already created, so the name and
  the IDs can end up disagreeing.

The template carries no OTA password. Anyone who can reach the node on your
network can reflash it through the ESPHome native API — the same position you
are in with the open web server on port 80. OTA from the Visit page is disabled
(`web_server: ota: false`); the captive portal keeps its OTA fallback while its
access point is up. Both are LAN-only here; this project does not expose either
to the internet. If you want a lock on the firmware door, add `ota:` `password:`
to your own copy of the template and a third `ota_password:` key to your local
`secrets.yaml`.

## Updating every node from the template

This is the payoff for all the naming rules above. The published
[template](esphome/l12plus.yaml) is the only file you edit; no node holds a copy
of it. Each node's card has a `packages:` entry pointing at the template on
`main`.

**To change something everywhere:**

1. Edit `esphome/l12plus.yaml` in the repo and push the commit to `main` — for
   example a trivial change like a sensor name, or a bump to `project.version`.
   Validate it first: a broken template breaks every node at once.
2. On **each** node's card in ESPHome Device Builder, click **Install** → **On
   the network**. No USB cable, no editing that node's YAML, no taking control
   again.
3. Each compile reads the same `@main` file, so all nodes end up on the same
   config. With a build folder already present this is a few minutes per node,
   plus 15–20 seconds for the OTA flash. Watch the logs afterwards.

**Why the naming rules matter here.** One name on every node means one set of
entity IDs, so the same automations and dashboards fit every node. See [Read
this first](#read-this-first).

**If a change goes wrong:** fix or revert that one published file, then install
the nodes again. There are no per-node copies to hunt down.

**Web view add-on file.** The template sets `web_server: js_include: "addons.js"`,
which serves a small JavaScript module as `/0.js` to put a docs link on the Visit
page. That file is **not** fetched from GitHub: `js_include` resolves relative to
the node's YAML, so copy [`esphome/addons.js`](esphome/addons.js) into the same
ESPHome config directory as each node's stub (for example
`/homeassistant/esphome/addons.js`) before compiling. Without it the build fails
on a missing file. The add-on only runs with `js_url` left at its default and
`local:` off — with `local: true` the embedded interface does not load `/0.js`.
The hosted version 3 interface itself comes from `oi.esphome.io`, so the browser
needs internet access unless you switch to `local: true` (which then disables the
add-on).

## Logging

`logger: INFO`, no hex dumps. Two readable lines, each written only when there's been a read:

- `Presence: yes | Light: 13` — on a light read, rate-limited by the **Log Interval** control on the device page (1–60 s, default 60 s, restored across reboots).
- `Room: 24.7C | RH: 38.9 | DS: 27.1C` — on the 60 s temperature poll.

The Visit page (`web_server` version 3) groups entities into **Key Data**, **Supporting**, **Controls**, **Diagnostics**, in that order, and shows the **Light Level** word from the calibration ladder alongside the raw `luminance` byte. Every field, and how to set the two calibration inputs, is described in [docs/device-view.md](docs/device-view.md).

<img src="images/visit-page-light-level.png" width="720" alt="Visit page showing Light Level: Gloaming">

Screenshot from the prototype: with the room lights on, the raw `luminance` byte reads **Gloaming**, with the two log lines and the boot hardware check visible in the Debug Log.

## Calibration

The printed case attenuates the radar's light reading, so thresholds must be set on the **in-case** scale, not by copying an uncovered module's 0–255 numbers. See [docs/calibration.md](docs/calibration.md).

Temperature, humidity and the DS18B20 are corrected by per-node inputs. Up to three DS probes can be attached: slot 0 auto-detects, slots 1 and 2 fill themselves on a 10 s rescan, each with its own offset and short-ID label — see [docs/temperature.md](docs/temperature.md). How the correction was derived, its 24-hour check (no gain error over air 18–21 °C, DS offsets constant) and the glued-build step test (k ≈ 0.065, down from 0.095) are in [docs/temperature-calibration.md](docs/temperature-calibration.md); the Visit page is described field by field in [docs/device-view.md](docs/device-view.md).

## Licence and credits

MIT — see [LICENSE](LICENSE). Upstream notices in [NOTICE](NOTICE).

Based on the Screek L12 DIY YAML (MIT). This project is **not affiliated with or endorsed by Screek or Hi-Link**; "Screek" and "L12" are used descriptively to indicate compatibility. Hi-Link protocol documents are linked, not bundled. Cropped seller product photos are included to help pick the right option.
