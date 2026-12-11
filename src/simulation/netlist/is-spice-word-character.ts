/** Check the ASCII letters, digits and underscore used in a directive name. */
export function isSpiceWordCharacter(char: string | undefined): boolean {
  if (char === undefined) return false
  return (
    (char >= "A" && char <= "Z") ||
    (char >= "a" && char <= "z") ||
    (char >= "0" && char <= "9") ||
    char === "_"
  )
}
