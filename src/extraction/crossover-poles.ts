import type { LossPole } from "./loss-pole"

/** Foster stages of z(s + shift) - z(shift): every R || L stage keeps positive elements, so it stays passive. */
export function crossoverPoles({
  poles,
  shift,
}: {
  poles: LossPole[]
  shift: number
}): LossPole[] {
  return poles.map((pole) => ({
    rate: pole.rate + shift,
    skin: (pole.skin * pole.rate) / (pole.rate + shift),
    dielectric: pole.dielectric,
  }))
}
