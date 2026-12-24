# Temperature readings

This node reports the ESP chip (internal), SHT40 (in the vented chamber), and up to three optional external DS18B20s. **Room Temperature** and **Relative Humidity** are corrected values; the ESP chip temperature is not.

## DS slots on an L12plus node

The template declares **three** `dallas_temp` slots and one 1-Wire bus on GPIO3:

| slot | entity | offset input |
|---|---|---|
| 0 (auto-detect) | `DS18B20 Temperature` | **PR Offset** |
| 1 | `DS18B20 1` | **DS Offset 1** |
| 2 | `DS18B20 2` | **DS Offset 2** |

**Slot 0 is the auto-detect slot** — `index: 0`, so it binds to the first DS18B20 found on the bus without you naming its address. A node with one probe therefore just works. Slots 1 and 2 use `index: 1` and `index: 2`; ESPHome requires an `index` (or `address`) on every sensor once more than one device is on the bus, so no slot is truly address-free in a multi-probe build. A 10 s `search()` + `set_address()` lambda rebinds all three, so plugging in another probe while the node is running fills the spare slots automatically — no reflash, no YAML edit. Empty slots read `unknown` with a harmless "Unable to select an address" warning.

Because index order follows ROM codes and changes when probes are added or removed, each slot publishes its **short ID** (last 8 hex characters of the bound address) as a `DS ID 0/1/2` text sensor. Record readings against the short ID, never the slot number; the offsets belong to the address. Probes are read round-robin so three 1-Wire conversions don't bunch up in the loop.

See [onewire-checker.md](onewire-checker.md) for the standalone multi-probe checker, and [wiring.md](wiring.md) for long leads.

## What is solid
- The ESP chip runs much hotter than room air (for example ~43–53 °C). It is not an ambient reading; use it as a device-health/self-heating indicator, and as the power proxy in the correction below.
- The SHT40 sits in a vented, heat-isolated chamber away from the ESP, but ESP-side heat still leaks into it. Its raw reading sits about 3 K above room air at normal dissipation.
- The published template corrects that with a linear coupling from the ESP chip temperature, and rescales RH to the corrected temperature. The measurements, the coefficient k, the choice of air anchor and the limits are in [temperature-calibration.md](temperature-calibration.md).
- k is a property of the build, not a constant of the design: gluing the divider cable hole cut it from 0.095 to ~0.065 on the prototype. Each node needs its own **SHT Coupling k**, derived from a heat step.
- A 24-hour run over air 18–21 °C found no gain error in the correction, and the DS18B20 offsets stayed constant; the sheet's per-probe offsets are fixed constants, not curves.

## What is not a calibrated "room temperature"
- No sensor here is a calibrated/traceable reference. The SHT40 is typically accurate to about ±0.2 °C (by spec), so it is the best reference on this node, but that is not a calibration certificate.
- The air anchor was chosen by agreement of many DS18B20 probes, not a lab thermometer; the coupling coefficient is conditional on that choice.
- DS18B20 sensors (especially cheap/clone parts) can disagree by more than their ±0.5 °C spec. In one test, two DS18B20s in the same spot (settled) read 20.88 °C and 26.31 °C while the SHT40 read 24.04 °C. Treat a DS18B20 as a second point, not a reference; give each node its own **PR Offset**.
- A Wiser TRV head in the same room tracked the same shape but with a moving offset (a TRV head can read warm while radiators fire, and placement/lag differ), so it is not a 1:1 room-air reference either.

## Prototype example (one spot, one moment)
- SHT40: 24.23 °C
- DS18B20 (on the floor): 23.25 °C
- ESP chip: 51.40 °C

These are raw readings from before the correction was added. They show why the ESP chip is useless as ambient, and why the SHT40 needs correcting even in its heat-isolated chamber.

## Practical guidance
- Use the corrected **Room Temperature** for room air; it is what Home Assistant sees in history, statistics, automations and dashboards.
- Use **ESP Temperature** only as a device-health/self-heating indicator.
- If you attach a DS18B20, compare it against the corrected room temperature (same air, settled) and set its slot's offset in Controls (**PR Offset** for slot 0, **DS Offset 1/2** for the others). Offsets are per probe, because clone scatter does not transfer. WS is the travelling reference: bring it into the room for calibration rather than fitting a dedicated DS to every node.
- See [device-view.md](device-view.md) for where each field lives and how to set the inputs.
