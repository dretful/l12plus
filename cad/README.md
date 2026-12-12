# CAD files

Two print-oriented, neutral-format STLs. Both are watertight (no open boundary
edges), Z-up with min Z = 0, and 55 × 77.5 mm in X/Y.

| file | triangles | Z height | vent holes on the z = 0 face |
|---|---|---|---|
| `L12plus_base.stl` | 36,180 | 13.0 mm | **6 round holes on the face**: four Ø6.00, one Ø5.00, one Ø4.00, clustered at Y 63.77–70.23 |
| `L12plus_lid.stl` | 6,788 | 4.5 mm | **10 × Ø5.00 holes** in 2 columns × 5 rows, X 10.50–42.50, Y 6.00 / 13.00 |

The maintainer's naming: **the lid has 6 holes, the base has 10**, and the base
is the face. File names follow the CAD export labels, so they are the other way
round from the part names: the 6-hole `L12plus_base.stl` is the lid and the
10-hole `L12plus_lid.stl` is the base. These are the **larger round-hole**
revision, chosen for printability. The small 1.09 × 1.09 mm **diamond vents are
on the sides of the base only** — an older diamond-vent face/lid design is not
published here.

## Printing

0.4 mm nozzle, 0.20 mm layer, 0.42–0.45 mm line width, 3–4 perimeters, no
supports. The files are already oriented for printing; don't rotate them.

The printer did **not** reproduce the small diamond side vents well: they had to
be drilled out with a **1 mm drill bit**.

## Orientation

Stand the case on its **short side with the vented base pointing into the room**.
**The base is the face**, because the LD2412 is mounted upside down beneath the
ESP32; the radar antenna and photodiode look through that face. Getting it wrong
makes presence and light readings useless. The two parts have different vent
patterns (6 clustered round holes on the lid vs the base's 10-hole 2-column
grid), so the
hole layout tells you which way is which. See the build photos in
[../images](../images).

## Source files

Only neutral exports are published. The parametric SolidWorks `.SLDPRT` sources
and the `SCREEK_L13_SENSOR.stl` measurement master are kept locally and are not
part of this repo.
