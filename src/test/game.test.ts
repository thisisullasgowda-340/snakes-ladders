import { describe, expect, it } from "vitest";
import {
  boardSquaresInDisplayOrder,
  nextPlayer,
  resolveMove,
  squareToCell,
} from "@/lib/game";

describe("zigzag board", () => {
  it("starts at the bottom-left and finishes at the top-left", () => {
    expect(squareToCell(1)).toEqual({ col: 0, row: 9 });
    expect(squareToCell(10)).toEqual({ col: 9, row: 9 });
    expect(squareToCell(11)).toEqual({ col: 9, row: 8 });
    expect(squareToCell(100)).toEqual({ col: 0, row: 0 });
  });

  it("numbers every square from 1 to 100 exactly once", () => {
    const squares = boardSquaresInDisplayOrder();
    expect(new Set(squares).size).toBe(100);
    expect(squares[0]).toBe(100);
    expect(squares[99]).toBe(10);
  });
});

describe("moves", () => {
  it("moves one square at a time", () => {
    expect(resolveMove(0, 3).steps).toEqual([1, 2, 3]);
  });

  it("climbs a ladder from its foot", () => {
    const move = resolveMove(1, 3);
    expect(move.jump).toEqual({ kind: "ladder", from: 4, to: 25 });
    expect(move.final).toBe(25);
  });

  it("slides down a snake from its head", () => {
    const move = resolveMove(95, 4);
    expect(move.jump).toEqual({ kind: "snake", from: 99, to: 41 });
    expect(move.final).toBe(41);
  });

  it("needs the exact number to reach 100", () => {
    const tooFar = resolveMove(97, 5);
    expect(tooFar.overshoot).toBe(true);
    expect(tooFar.final).toBe(97);
    expect(tooFar.steps).toEqual([]);
    const exact = resolveMove(97, 3);
    expect(exact.won).toBe(true);
    expect(exact.final).toBe(100);
  });
});

describe("turns", () => {
  it("gives another turn after a six", () => {
    expect(nextPlayer(1, 6, 3)).toBe(1);
  });

  it("passes to the next player and wraps around", () => {
    expect(nextPlayer(0, 4, 2)).toBe(1);
    expect(nextPlayer(3, 2, 4)).toBe(0);
  });
});
