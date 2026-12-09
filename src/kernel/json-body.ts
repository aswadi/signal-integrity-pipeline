/** Today's jsonFile byte format. */
export const jsonBody = (value: unknown): string =>
  JSON.stringify(value, null, 2) + "\n"
