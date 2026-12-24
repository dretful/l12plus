# Wiring

Short wires soldered at both ends, no connector. The SHT40 is a bare 13 × 10 mm
board with pads `VIN / GND / SCL / SDA` on the 10 mm edge and a ~Ø3.2 mm corner
hole for an M3 fixing.

| connection | ESP pin |
|---|---|
| SHT40 VIN | 3V3 |
| SHT40 GND | GND |
| SHT40 SCL | **GPIO4** |
| SHT40 SDA | **GPIO5** |
| DS18B20 VDD | 3V3 |
| DS18B20 GND | GND |
| DS18B20 DQ | **GPIO3** |
| 4.7 kΩ resistor | GPIO3 → 3V3, fitted at the ESP end |

One 4.7 kΩ pull-up per ESP, not per sensor. Without it the one-wire bus won't
read. ESPHome's one-wire GPIO hub needs that external pull-up.

**With a single DS18B20 you do not need to find its 64-bit ROM address in
advance.** Slot 0 (the auto-detect slot, `index: 0`) binds to the first device
found; the scan prints the address in the log anyway. The template has three
slots with `index: 0..2` — ESPHome requires an `index` (or `address`) on every
sensor once more than one device is on the bus. A 10 s rebind fills spare slots
at runtime; see [temperature.md](temperature.md), "DS slots on an L12plus node".

Probe leads may be up to **3 m** — useful for ceiling / floor / shaded-level
positions. Keep one pull-up at the ESP end, avoid a star topology (single bus run
with short stubs or daisy-chain), and watch for `Found no devices!` or
`1-wire bus is held low` on enumeration with long leads; a 2.2 kΩ pull-up is the
first thing to try if it's flaky.

Already in use on the ESP, so don't clash: GPIO11 (UART TX), GPIO7 (UART RX),
GPIO13 (status LED), GPIO12 (Red Info Light).

## Case and mechanical notes

* Route the SHT40 wires through the **Ø5 mm hole in the divider**. That's why
  the hole isn't smaller — four wires plus glue. Put a **dab of hot glue over the
  cable hole** once the wires are through, to stop heat bleeding out of the ESP
  section into the room-sensor chamber.
* The SHT40 sits in the vented, heat-isolated chamber behind the double wall
  (two 1.5 mm walls + 2.5 mm sealed air gap = 5.5 mm).
* The **clips that hold the ESP** may need a slight adjustment with a soldering
  iron to fit the board.
* The DS18B20 hole is **drilled into the case side** if needed; secure the cable
  with hot glue. The sensor sits on the end of a wire (up to 3 m), away from case
  heat — long enough for stratification measurements in the room.
* **Mounting:** stand the case on its short side with the vented base facing the
  room. The base is the face (6 holes; the lid has 10) because the LD2412 is
  mounted upside down beneath the ESP32. The radar antenna and the photodiode
  look through that face; the different hole patterns tell you which way is
  which.

## Print settings

0.4 mm nozzle, 0.20 mm layer, 0.42–0.45 mm line width, 3–4 perimeters, no
supports. The small diamond vents are on the sides of the base only; see
[cad/README.md](../cad/README.md) for the drilling note.

## Power

Hi-Link requires the supply to deliver more than 200 mA. Wi-Fi transmit bursts
on the ESP32-C3 can dip a marginal shared hub; a dedicated USB supply per node
avoids that. No capacitor was needed on the prototype with its own supply.
