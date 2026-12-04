import { bank, exampleFingering, getPhrase, guidePhrase, noteAt, type Cell } from "./phrases";

export type Exercise = {
  readonly phraseId: string;
  readonly phase: "first" | "second" | "comparison";
  readonly first: readonly Cell[];
  readonly second: readonly Cell[];
  readonly wrong: boolean;
  readonly revealed: boolean;
  readonly revealedZones: readonly ("first" | "second")[];
};

export type PracticeKind = "guide" | "practice" | "review";
export type Session = {
  id: string;
  kind: PracticeKind;
  phraseIds: readonly string[];
  current: Exercise;
  previous: readonly Exercise[];
};
export type CompletedSession = {
  id: string;
  kind: PracticeKind;
  completedAt: string;
  exercises: readonly Exercise[];
};
export type AnswerError = { index: number; kind: "octave" | "pitch"; expected: number; actual: number };

export function createExercise(phraseId: string): Exercise {
  return { phraseId, phase: "first", first: [], second: [], wrong: false, revealed: false, revealedZones: [] };
}

export function putCell(exercise: Exercise, cell: Cell): Exercise {
  const { phase } = exercise;
  const phrase = getPhrase(exercise.phraseId);
  if (!phrase || phase === "comparison" || exercise[phase].length >= phrase.pitches.length) return exercise;
  const [low, high] = phrase.zones[phase === "first" ? 0 : 1];
  if (!Number.isInteger(cell.fret) || cell.fret < low || cell.fret > high) return exercise;
  return { ...exercise, [phase]: [...exercise[phase], cell] };
}

export function removeCell(exercise: Exercise): Exercise {
  const { phase } = exercise;
  if (phase === "comparison" || !exercise[phase].length) return exercise;
  return { ...exercise, [phase]: exercise[phase].slice(0, -1) };
}

export function checkAnswer(exercise: Exercise): { exercise: Exercise; error?: AnswerError } {
  const { phase } = exercise;
  const phrase = getPhrase(exercise.phraseId);
  if (!phrase || phase === "comparison" || exercise[phase].length !== phrase.pitches.length) return { exercise };
  const pitches = exercise[phase].map(noteAt);
  const index = phrase.pitches.findIndex((pitch, i) => pitch !== pitches[i]);
  if (index === -1) return { exercise: { ...exercise, phase: phase === "first" ? "second" : "comparison" } };
  const expected = phrase.pitches[index]!;
  const actual = pitches[index]!;
  return {
    exercise: { ...exercise, wrong: true },
    error: { index, expected, actual, kind: (expected - actual) % 12 === 0 ? "octave" : "pitch" },
  };
}

export function revealAnswer(exercise: Exercise): Exercise {
  const { phase } = exercise;
  const phrase = getPhrase(exercise.phraseId);
  if (!phrase || phase === "comparison") return exercise;
  return {
    ...exercise,
    [phase]: exampleFingering(phrase, phrase.zones[phase === "first" ? 0 : 1]),
    phase: phase === "first" ? "second" : "comparison",
    revealed: true,
    revealedZones: [...exercise.revealedZones, phase],
  };
}

export function createSession(id: string, kind: PracticeKind, phraseIds: readonly string[]): Session {
  const first = phraseIds[0];
  if (!first) throw new Error("A set needs at least one phrase.");
  return { id, kind, phraseIds, current: createExercise(first), previous: [] };
}

export function nextExercise(session: Session): Session {
  const next = session.phraseIds[session.previous.length + 1];
  if (session.current.phase !== "comparison" || !next) return session;
  return { ...session, previous: [...session.previous, session.current], current: createExercise(next) };
}

export function finishSession(history: readonly CompletedSession[], session: Session, completedAt: string): readonly CompletedSession[] {
  if (session.current.phase !== "comparison" || session.previous.length + 1 !== session.phraseIds.length) return history;
  if (history.some(({ id }) => id === session.id)) return history;
  return [{ id: session.id, kind: session.kind, completedAt, exercises: [...session.previous, session.current] }, ...history];
}

export function reviewIds(history: readonly CompletedSession[]) {
  const seen = new Set<string>();
  const needsReview: string[] = [];
  for (const session of history) {
    if (session.kind === "guide") continue;
    for (const exercise of session.exercises) {
      if (!getPhrase(exercise.phraseId) || seen.has(exercise.phraseId)) continue;
      if (exercise.wrong || exercise.revealed) needsReview.push(exercise.phraseId);
      seen.add(exercise.phraseId);
    }
  }
  return needsReview.slice(0, 5);
}

export function startPractice(history: readonly CompletedSession[]) {
  const exercises = bank.filter(({ id }) => id !== guidePhrase.id);
  const completed = history.filter(({ kind }) => kind === "practice").length;
  return Array.from({ length: 5 }, (_, i) => exercises[(completed * 5 + i) % exercises.length]!);
}
