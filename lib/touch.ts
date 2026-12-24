import { z } from "zod";
import { objectIn } from "./model-answer";

/**
 * A change to what plays, as a model writes it down ("mach es dreckiger und gib
 * ihm einen Schlag wie in einem Keller"; lib/deck.ts asks for it). What is kept
 * is soundkit's `Touch`, and only where it is one: a groove the player has, a
 * pad it has, and numbers inside the range a hand could set.
 */
export const Grooves = z.array(z.string().min(1).max(40)).min(1).max(60);
export const MAX_WORDS = 300;

export type ReadTouch = {
  beat?: string | boolean;
  bpm?: number;
  bass?: boolean;
  effects?: Partial<Record<"drive" | "echo" | "space", number>>;
  tone?: number;
  rate?: number;
  vinyl?: boolean;
  pads?: Partial<Record<(typeof PADS)[number], number>>;
  semitones?: number;
  low?: number;
  level?: number;
  reset?: boolean;
};
/** The pads a sentence may switch on that no other field here already says. */
const PADS = ["radio", "chop", "stutter"] as const;

/** Three semitones down or up, as on a record: the player's own "slower" and "faster". */
const SLOWEST = 2 ** (-3 / 12);
const FASTEST = 2 ** (3 / 12);

const number = (value: unknown, least: number, most: number): number | undefined =>
  typeof value === "number" && Number.isFinite(value)
    ? Math.min(most, Math.max(least, value))
    : undefined;

/** The model's answer, kept only where it is a change the player can make. Null when it is none. */
export function readModelTouch(answer: string, grooves: readonly string[]): ReadTouch | null {
  const said = objectIn(answer);
  if (!said) return null;

  const touch: ReadTouch = {};
  if (said.reset === true) return { reset: true };
  if (typeof said.beat === "boolean") touch.beat = said.beat;
  else if (typeof said.beat === "string" && grooves.includes(said.beat)) touch.beat = said.beat;
  const bpm = number(said.bpm, 50, 190);
  if (bpm !== undefined) touch.bpm = Math.round(bpm);
  if (typeof said.bass === "boolean") touch.bass = said.bass;
  if (said.effects && typeof said.effects === "object" && !Array.isArray(said.effects)) {
    const effects: NonNullable<ReadTouch["effects"]> = {};
    for (const name of ["drive", "echo", "space"] as const) {
      const amount = number((said.effects as Record<string, unknown>)[name], 0, 1);
      if (amount !== undefined) effects[name] = amount;
    }
    if (Object.keys(effects).length) touch.effects = effects;
  }
  const tone = number(said.tone, -1, 1);
  if (tone !== undefined && tone !== 0) touch.tone = tone;
  const rate = number(said.rate, SLOWEST, FASTEST);
  if (rate !== undefined && rate !== 1) {
    touch.rate = rate;
    touch.vinyl = true;
  }
  if (said.pads && typeof said.pads === "object" && !Array.isArray(said.pads)) {
    const pads: NonNullable<ReadTouch["pads"]> = {};
    for (const name of PADS) {
      const amount = number((said.pads as Record<string, unknown>)[name], 0, 1);
      if (amount !== undefined) pads[name] = amount;
    }
    if (Object.keys(pads).length) touch.pads = pads;
  }
  const semitones = number(said.semitones, -3, 3);
  if (semitones) touch.semitones = Math.round(semitones);
  for (const name of ["low", "level"] as const) {
    const amount = number(said[name], -1, 1);
    if (amount) touch[name] = amount;
  }
  return Object.keys(touch).length ? touch : null;
}
