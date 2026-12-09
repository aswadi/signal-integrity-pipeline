/** What the diagnostic is about, so messages (#51, #52) can name records, not just say "failed". */
export interface DiagnosticSubject {
  kind:
    | "record"
    | "lane"
    | "cell"
    | "experiment"
    | "probe"
    | "model"
    | "artifact"
    | "option"
    | "solver"
  id: string
}
