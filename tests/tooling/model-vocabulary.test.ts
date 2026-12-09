import { test } from "bun:test"
import assert from "node:assert/strict"
import {
  checkModelVocabulary,
  parseVocabulary,
} from "../../scripts/check-vocabulary"

test("the model only exports one correctly named domain type per file", () => {
  const vocab = parseVocabulary(
    "domain:\n  board: a physical board\n  cross: across the route\n  section: a route interval\nabbreviations:\n  rlgc: line matrices\ngeneral:\n  - state input output options plan context\n",
  )
  for (const [file, text] of [
    ["board.ts", "export interface Board {}"],
    ["cross-section.ts", "export type CrossSection = {}"],
    ["rlgc.ts", "export type Rlgc = {}"],
    ["index.ts", 'export type { Board } from "./board"'],
  ]) {
    assert.doesNotThrow(() => checkModelVocabulary({ file, text, vocab }))
  }
  for (const [file, text] of [
    ["board.ts", "export interface Board {}\nexport type Rlgc = {}"],
    ["board.ts", "interface Board {}"],
    ["deck.ts", "export type Board = {}"],
    ["index.ts", 'export { Board } from "./board"'],
    ["board.ts", 'import { Deck } from "./deck"\nexport type Board = Deck'],
  ]) {
    assert.throws(() => checkModelVocabulary({ file, text, vocab }))
  }
  for (const suffix of [
    "State",
    "Input",
    "Output",
    "Options",
    "Plan",
    "Context",
  ]) {
    assert.throws(
      () =>
        checkModelVocabulary({
          file: `board-${suffix.toLowerCase()}.ts`,
          text: `export interface Board${suffix} {}`,
          vocab,
        }),
      /must be a domain word or abbreviation/,
    )
  }
})
