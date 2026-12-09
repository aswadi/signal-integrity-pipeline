import type { Circle } from "graphics-debug"
import type { Copper } from "../model"
import { toBoardPoint } from "./copper/to-board-point"
import type { CopperPoint } from "./geometry/types"
import { planColors } from "./plan-visual-types"

/** Graphics circles have fixed stroke widths, so make a ring from two fills. */
function drawRing({
  point,
  radiusMm,
  borderMm,
  color,
  label,
}: {
  point: Readonly<CopperPoint>
  radiusMm: number
  borderMm: number
  color: string
  label: string
}): Circle[] {
  const center = toBoardPoint(point)
  return [
    { center, radius: radiusMm, fill: color, label },
    { center, radius: radiusMm - borderMm, fill: "white", label },
  ]
}

/** Draw via barrels and pad contact points above the wires. */
export function drawContacts({
  geometry,
  unitMm,
}: {
  geometry: Copper
  unitMm: number
}): Circle[] {
  const borderMm = unitMm * 0.2
  return [
    ...geometry.padContacts.flatMap(({ point, layer }) =>
      drawRing({
        point,
        radiusMm: unitMm * 0.5,
        borderMm,
        color: planColors.ink,
        label: `Pad · ${layer}`,
      }),
    ),
    ...geometry.vias.flatMap(({ point, layers, outerDiameterMm }) =>
      drawRing({
        point,
        radiusMm: Math.max(outerDiameterMm / 2, unitMm * 0.55),
        borderMm: unitMm * 0.3,
        color: planColors.ideal,
        label: `Via · ${layers.join(" / ")}`,
      }),
    ),
  ]
}
