import { describe, expect, it } from "vitest";
import {
  bank, cellsFor, checkAnswer, createExercise, createSession, finishSession, nextExercise,
  noteAt, putCell, removeCell, revealAnswer, reviewIds, startPractice,
} from "../src/index.js";

const demo = bank[0]!;
const zoneOne = [{ string: 3, fret: 0 }, { string: 3, fret: 2 }, { string: 2, fret: 0 }, { string: 2, fret: 3 }] as const;
const zoneTwo = [{ string: 4, fret: 5 }, { string: 4, fret: 7 }, { string: 3, fret: 4 }, { string: 3, fret: 7 }] as const;

describe("phrase bank", () => {
  it("contains 36 independent practice phrases with two playable positions", () => {
    expect(bank).toHaveLength(36);
    expect(new Set(bank.map((phrase) => phrase.id)).size).toBe(36);
    for (const phrase of bank) {
      expect(phrase.pitches.length).toBeGreaterThanOrEqual(3);
      expect(phrase.pitches.length).toBeLessThanOrEqual(5);
      expect(phrase.zones[0][1]).toBeLessThan(phrase.zones[1][0]);
      for (const zone of phrase.zones) {
        expect(zone[1] - zone[0]).toBeLessThanOrEqual(4);
        for (const pitch of phrase.pitches) expect(cellsFor(pitch, zone).length).toBeGreaterThan(0);
      }
    }
  });

  it("maps the two published fingerings to the same exact pitches", () => {
    expect(zoneOne.map(noteAt)).toEqual([55, 57, 59, 62]);
    expect(zoneTwo.map(noteAt)).toEqual(demo.pitches);
    expect(cellsFor(59, [0, 4])).toEqual([{ string: 2, fret: 0 }, { string: 3, fret: 4 }]);
  });
});

describe("two-position practice", () => {
  it("requires both positions and preserves the user's fingering", () => {
    let exercise = createExercise(demo.id);
    for (const cell of zoneOne) exercise = putCell(exercise, cell);
    exercise = checkAnswer(exercise).exercise;
    expect(exercise.phase).toBe("second");
    for (const cell of zoneTwo) exercise = putCell(exercise, cell);
    exercise = checkAnswer(exercise).exercise;
    expect(exercise).toMatchObject({ phase: "comparison", first: zoneOne, second: zoneTwo, wrong: false, revealed: false });
  });

  it("rejects out-of-zone input and locates the first wrong note", () => {
    const empty = createExercise(demo.id);
    expect(putCell(empty, zoneTwo[0])).toBe(empty);
    const early = putCell(empty, zoneOne[0]);
    expect(checkAnswer(early).exercise).toBe(early);
    const offByOctave = { ...early, first: [{ string: 1, fret: 3 }, ...zoneOne.slice(1)] } as const;
    const result = checkAnswer(offByOctave);
    expect(result.error).toEqual({ index: 0, kind: "octave", actual: 67, expected: 55 });
    expect(result.exercise.wrong).toBe(true);
    expect(removeCell(result.exercise).first).toHaveLength(3);
  });

  it("accepts two positions for a pitch when both fit the assigned zone", () => {
    const phrase = bank.find((item) => item.pitches.includes(59) && item.zones[0][0] === 0 && item.zones[0][1] === 4)!;
    let exercise = createExercise(phrase.id);
    for (const pitch of phrase.pitches) {
      exercise = putCell(exercise, cellsFor(pitch, phrase.zones[0]).at(-1)!);
    }
    expect(checkAnswer(exercise).exercise.phase).toBe("second");
  });

  it("records reveal and review without double-counting a completed set", () => {
    let session = createSession("example", "practice", [demo.id]);
    expect(nextExercise(session)).toBe(session);
    const solved = revealAnswer(revealAnswer(session.current));
    session = { ...session, current: solved };
    const finished = finishSession([], session, "2026-12-04T00:00:00Z");
    expect(finished).toHaveLength(1);
    expect(finished[0]?.exercises[0]).toMatchObject({ revealed: true, first: zoneOne });
    expect(finishSession(finished, session, "2026-12-04T01:00:00Z")).toEqual(finished);
    expect(reviewIds(finished)).toEqual([demo.id]);
    expect(startPractice(finished).map((phrase) => phrase.id)).toHaveLength(5);
  });
});
