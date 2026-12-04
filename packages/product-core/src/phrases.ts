import source from "./phrase-bank.json";

export const bankVersion = 1;
const tuning = [64, 59, 55, 50, 45, 40] as const;
export const strings = [1, 2, 3, 4, 5, 6] as const;
export type GuitarString = (typeof strings)[number];
export type Cell = { readonly string: GuitarString; readonly fret: number };
export type Zone = readonly [number, number];
const zonePairs = [
  [[0, 3], [4, 7]], [[0, 4], [5, 9]], [[2, 5], [7, 10]], [[3, 6], [8, 11]], [[4, 7], [8, 12]],
] as const satisfies readonly (readonly [Zone, Zone])[];

export type Phrase = {
  id: string;
  level: number;
  pitches: readonly number[];
  zones: readonly [Zone, Zone];
};

export const bank: readonly Phrase[] = source.map((row) => {
  const [id, level, pair, pitches] = row as [string, number, number, number[]];
  return { id, level, pitches, zones: zonePairs[pair]! };
});
const phrases = new Map(bank.map((phrase) => [phrase.id, phrase]));
export const guidePhrase = bank[0]!;

export function getPhrase(id: string) {
  return phrases.get(id);
}

export function noteAt(cell: Cell) {
  return tuning[cell.string - 1]! + cell.fret;
}

export function fretsIn([low, high]: Zone) {
  return Array.from({ length: high - low + 1 }, (_, index) => low + index);
}

export function cellsFor(pitch: number, [low, high]: Zone): Cell[] {
  return strings.flatMap((string) => {
    const fret = pitch - noteAt({ string, fret: 0 });
    return fret >= low && fret <= high ? [{ string, fret }] : [];
  });
}

export function exampleFingering(phrase: Phrase, zone: Zone) {
  return phrase.pitches.map((pitch) => cellsFor(pitch, zone)[0]!);
}

export function noteName(pitch: number) {
  const names = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
  return `${names[pitch % 12]}${Math.floor(pitch / 12) - 1}`;
}
