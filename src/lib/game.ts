export const BOARD_SIZE = 10;
export const FINAL_SQUARE = 100;
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 4;

export const LADDERS: Readonly<Record<number, number>> = {
  4: 25,
  13: 46,
  33: 49,
  42: 63,
  50: 69,
  62: 81,
  74: 92,
};

export const SNAKES: Readonly<Record<number, number>> = {
  27: 5,
  40: 3,
  43: 18,
  54: 31,
  66: 45,
  76: 58,
  89: 53,
  99: 41,
};

export type Jump = { kind: "ladder" | "snake"; from: number; to: number };

export type MoveResult = {
  /** Squares visited one step at a time, excluding the start square. */
  steps: number[];
  /** Ladder or snake taken after the steps, if any. */
  jump: Jump | null;
  /** Square the token ends on. */
  final: number;
  /** True when the roll would pass 100, so the token stays put. */
  overshoot: boolean;
  won: boolean;
};

/** Column (0 = left) and row (0 = top) of a square on the zigzag board. */
export function squareToCell(square: number): { col: number; row: number } {
  const index = square - 1;
  const rowFromBottom = Math.floor(index / BOARD_SIZE);
  const offset = index % BOARD_SIZE;
  const col = rowFromBottom % 2 === 0 ? offset : BOARD_SIZE - 1 - offset;
  return { col, row: BOARD_SIZE - 1 - rowFromBottom };
}

/** Centre of a square in a 0–100 coordinate space. */
export function squareCenter(square: number): { x: number; y: number } {
  const { col, row } = squareToCell(square);
  return { x: col * 10 + 5, y: row * 10 + 5 };
}

/** Squares in visual order, top-left first, for laying out a grid. */
export function boardSquaresInDisplayOrder(): number[] {
  const squares: number[] = [];
  for (let row = 0; row < BOARD_SIZE; row++) {
    const rowFromBottom = BOARD_SIZE - 1 - row;
    for (let col = 0; col < BOARD_SIZE; col++) {
      const offset = rowFromBottom % 2 === 0 ? col : BOARD_SIZE - 1 - col;
      squares.push(rowFromBottom * BOARD_SIZE + offset + 1);
    }
  }
  return squares;
}

export function jumpAt(square: number): Jump | null {
  const up = LADDERS[square];
  if (up !== undefined) return { kind: "ladder", from: square, to: up };
  const down = SNAKES[square];
  if (down !== undefined) return { kind: "snake", from: square, to: down };
  return null;
}

/** Work out a move. Position 0 means the token has not entered the board yet. */
export function resolveMove(position: number, roll: number): MoveResult {
  if (position + roll > FINAL_SQUARE) {
    return { steps: [], jump: null, final: position, overshoot: true, won: false };
  }
  const steps: number[] = [];
  for (let square = position + 1; square <= position + roll; square++) steps.push(square);
  const landed = position + roll;
  const jump = jumpAt(landed);
  const final = jump ? jump.to : landed;
  return { steps, jump, final, overshoot: false, won: final === FINAL_SQUARE };
}

/** A six earns another turn; otherwise play passes to the next player. */
export function nextPlayer(current: number, roll: number, playerCount: number): number {
  return roll === 6 ? current : (current + 1) % playerCount;
}

export function rollDie(random: () => number = Math.random): number {
  return Math.min(6, Math.floor(random() * 6) + 1);
}
