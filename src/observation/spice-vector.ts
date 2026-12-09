/** One ngspice variable, with its raw name, declared kind and ordered samples. */
export interface SpiceVector {
  name: string
  type: string
  values: number[]
}
