import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";

import {
  BOARD_SIZE,
  FINAL_SQUARE,
  LADDERS,
  SNAKES,
  boardSquaresInDisplayOrder,
  nextPlayer,
  resolveMove,
  rollDie,
  squareCenter,
  squareToCell,
} from "@/lib/game";

const PLAYER_DETAILS = [
  { name: "Red", color: "var(--player-red)" },
  { name: "Blue", color: "var(--player-blue)" },
  { name: "Yellow", color: "var(--player-yellow)" },
  { name: "Purple", color: "var(--player-purple)" },
] as const;

const TOKEN_OFFSETS = [
  { x: -16, y: -16 },
  { x: 16, y: -16 },
  { x: -16, y: 16 },
  { x: 16, y: 16 },
] as const;

const DICE_LAYOUT: Record<number, readonly { col: number; row: number }[]> = {
  1: [{ col: 2, row: 2 }],
  2: [{ col: 1, row: 1 }, { col: 3, row: 3 }],
  3: [{ col: 1, row: 1 }, { col: 2, row: 2 }, { col: 3, row: 3 }],
  4: [{ col: 1, row: 1 }, { col: 3, row: 1 }, { col: 1, row: 3 }, { col: 3, row: 3 }],
  5: [{ col: 1, row: 1 }, { col: 3, row: 1 }, { col: 2, row: 2 }, { col: 1, row: 3 }, { col: 3, row: 3 }],
  6: [{ col: 1, row: 1 }, { col: 1, row: 2 }, { col: 1, row: 3 }, { col: 3, row: 1 }, { col: 3, row: 2 }, { col: 3, row: 3 }],
};

const BOARD_SQUARES = boardSquaresInDisplayOrder();
const SNAKE_COLORS = ["var(--snake-one)", "var(--snake-two)", "var(--snake-three)"] as const;

function pause(milliseconds: number) {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  return new Promise<void>((resolve) => window.setTimeout(resolve, reducedMotion ? 0 : milliseconds));
}

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Roll & Rise — Snakes and Ladders" },
      {
        name: "description",
        content: "A cheerful pass-and-play snakes and ladders game for two to four players.",
      },
      { property: "og:title", content: "Roll & Rise — Snakes and Ladders" },
      {
        property: "og:description",
        content: "Take turns, climb ladders, dodge snakes, and race to square 100.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GamePage,
});

function GamePage() {
  const [playerCount, setPlayerCount] = useState(2);
  const [positions, setPositions] = useState([0, 0, 0, 0]);
  const [turn, setTurn] = useState(0);
  const [diceValue, setDiceValue] = useState(1);
  const [isBusy, setIsBusy] = useState(false);
  const [isRolling, setIsRolling] = useState(false);
  const [winner, setWinner] = useState<number | null>(null);
  const [message, setMessage] = useState("Red is up first. Roll when you're ready.");

  const currentPlayer = PLAYER_DETAILS[turn] ?? PLAYER_DETAILS[0];
  const winningPlayer = winner === null ? null : PLAYER_DETAILS[winner] ?? PLAYER_DETAILS[0];

  function restart(nextCount = playerCount) {
    setPlayerCount(nextCount);
    setPositions([0, 0, 0, 0]);
    setTurn(0);
    setDiceValue(1);
    setWinner(null);
    setMessage("Red is up first. Roll when you're ready.");
  }

  async function roll() {
    if (isBusy || winner !== null) return;
    setIsBusy(true);
    setIsRolling(true);
    setMessage(`${currentPlayer.name} is rolling…`);

    try {
      let value = 1;
      for (let frame = 0; frame < 9; frame++) {
        value = rollDie();
        setDiceValue(value);
        await pause(78);
      }
      setIsRolling(false);

      const start = positions[turn] ?? 0;
      const move = resolveMove(start, value);
      for (const square of move.steps) {
        setPositions((previous) => previous.map((position, index) => (index === turn ? square : position)));
        await pause(175);
      }

      if (move.jump) {
        await pause(250);
        setPositions((previous) =>
          previous.map((position, index) => (index === turn ? move.jump?.to ?? position : position)),
        );
        await pause(320);
      }

      if (move.won) {
        setWinner(turn);
        setMessage(`${currentPlayer.name} wins! You reached 100 exactly.`);
        return;
      }

      const next = nextPlayer(turn, value, playerCount);
      setTurn(next);
      const nextName = PLAYER_DETAILS[next]?.name ?? "Red";
      const detail = move.overshoot
        ? `Needs exactly ${FINAL_SQUARE - start} to finish, so stays on ${start || "start"}.`
        : move.jump?.kind === "ladder"
          ? `Climbs the ladder to ${move.jump.to}!`
          : move.jump?.kind === "snake"
            ? `A snake slides down to ${move.jump.to}.`
            : `Moves to square ${move.final}.`;
      const turnNote = value === 6 ? `${nextName} rolls again.` : `${nextName}'s turn.`;
      setMessage(`${currentPlayer.name} rolled ${value}. ${detail} ${turnNote}`);
    } finally {
      setIsRolling(false);
      setIsBusy(false);
    }
  }

  return (
    <main className="app-shell">
      <header className="site-header">
        <div>
          <p className="eyebrow">A LITTLE FRIENDLY COMPETITION</p>
          <h1>Roll <span>&amp;</span> Rise</h1>
        </div>
        <div className="header-note">
          <span className="header-note-dot" aria-hidden="true" />
          Pass the device. Share the luck.
        </div>
      </header>

      <section className="game-layout" aria-label="Snakes and ladders game">
        <section className="board-card" aria-labelledby="board-heading">
          <div className="board-heading-row">
            <div>
              <p className="section-kicker">THE CLIMB</p>
              <h2 id="board-heading">Make your way to 100</h2>
            </div>
            <span className="board-size-pill">10 × 10</span>
          </div>

          <div className="board-frame">
            <svg
              className="game-board"
              viewBox="0 0 100 100"
              role="img"
              aria-label="A 10 by 10 board numbered from 1 at the bottom-left to 100 at the top-left in a zigzag. Ladders go up and snakes slide down."
              preserveAspectRatio="xMidYMid meet"
            >
              <title>Roll &amp; Rise game board</title>
              <desc>One hundred numbered squares arranged in alternating rows, with drawn ladders, snakes, and player tokens.</desc>

              {BOARD_SQUARES.map((square) => {
                const { col, row } = squareToCell(square);
                const tone = (col + row) % 2 === 0 ? "board-cell-light" : "board-cell-deep";
                return (
                  <g key={square}>
                    <rect
                      className={`board-cell ${tone}`}
                      x={col * 10}
                      y={row * 10}
                      width="10"
                      height="10"
                      rx="0.7"
                    />
                    <text className="tile-number" x={col * 10 + 1.15} y={row * 10 + 2.45}>
                      {square}
                    </text>
                  </g>
                );
              })}

              {Object.entries(LADDERS).map(([fromLabel, destination]) => {
                const fromSquare = Number(fromLabel);
                const from = squareCenter(fromSquare);
                const to = squareCenter(destination);
                const length = Math.hypot(to.x - from.x, to.y - from.y);
                const angle = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
                return (
                  <g
                    key={`ladder-${fromSquare}`}
                    className="ladder-art"
                    transform={`translate(${from.x} ${from.y}) rotate(${angle})`}
                    aria-hidden="true"
                  >
                    <line x1="2" y1="-1.1" x2={length - 2} y2="-1.1" />
                    <line x1="2" y1="1.1" x2={length - 2} y2="1.1" />
                    {Array.from({ length: Math.max(2, Math.floor(length / 3.2)) }, (_, index) => {
                      const rung = 4 + index * ((length - 8) / Math.max(2, Math.floor(length / 3.2) - 1));
                      return <line key={index} className="ladder-rung" x1={rung} y1="-1.1" x2={rung} y2="1.1" />;
                    })}
                  </g>
                );
              })}

              {Object.entries(SNAKES).map(([fromLabel, destination], index) => {
                const from = squareCenter(Number(fromLabel));
                const to = squareCenter(destination);
                const dx = to.x - from.x;
                const dy = to.y - from.y;
                const length = Math.hypot(dx, dy) || 1;
                const bend = index % 2 === 0 ? 1 : -1;
                const offsetX = (-dy / length) * 5.2 * bend;
                const offsetY = (dx / length) * 5.2 * bend;
                const control = `C ${from.x + dx * 0.28 + offsetX} ${from.y + dy * 0.28 + offsetY}, ${from.x + dx * 0.72 - offsetX} ${from.y + dy * 0.72 - offsetY}, ${to.x} ${to.y}`;
                const color = SNAKE_COLORS[index % SNAKE_COLORS.length] ?? SNAKE_COLORS[0];
                return (
                  <g key={`snake-${fromLabel}`} aria-hidden="true">
                    <path className="snake-outline" d={`M ${from.x} ${from.y} ${control}`} />
                    <path className="snake-body" d={`M ${from.x} ${from.y} ${control}`} style={{ stroke: color }} />
                    <circle className="snake-head" cx={from.x} cy={from.y} r="1.55" style={{ fill: color }} />
                    <circle className="snake-eye" cx={from.x - 0.48} cy={from.y - 0.45} r="0.42" />
                    <circle className="snake-eye" cx={from.x + 0.48} cy={from.y - 0.45} r="0.42" />
                    <circle className="snake-pupil" cx={from.x - 0.48} cy={from.y - 0.42} r="0.17" />
                    <circle className="snake-pupil" cx={from.x + 0.48} cy={from.y - 0.42} r="0.17" />
                  </g>
                );
              })}

              {positions.slice(0, playerCount).map((position, playerIndex) => {
                if (position === 0) return null;
                const center = squareCenter(position);
                const offset = TOKEN_OFFSETS[playerIndex] ?? TOKEN_OFFSETS[0];
                const player = PLAYER_DETAILS[playerIndex] ?? PLAYER_DETAILS[0];
                return (
                  <g
                    key={player.name}
                    className="game-token"
                    transform={`translate(${center.x + offset.x} ${center.y + offset.y})`}
                    style={{ transition: "transform 155ms ease-out" }}
                  >
                    <circle className="token-shadow" r="1.9" />
                    <circle className="token-disc" r="1.7" style={{ fill: player.color }} />
                    <text className="token-number" textAnchor="middle" dominantBaseline="central">
                      {playerIndex + 1}
                    </text>
                    <title>{`${player.name} player on square ${position}`}</title>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="board-footer">
            <span>Start at 1</span>
            <div className="board-legend" aria-label="Board legend">
              <span><i className="legend-ladder" aria-hidden="true" /> Ladder up</span>
              <span><i className="legend-snake" aria-hidden="true">∿</i> Snake down</span>
            </div>
            <span>Finish at 100</span>
          </div>
        </section>

        <aside className="game-sidebar" aria-label="Game controls and players">
          <section className="turn-card" aria-label="Current turn and dice">
            <div className="turn-topline">
              <span className="section-kicker">{winningPlayer ? "GAME COMPLETE" : "CURRENT TURN"}</span>
              <span className={`turn-indicator ${winner !== null ? "is-winner" : ""}`} aria-hidden="true" />
            </div>
            <h2 className="turn-heading">
              {winningPlayer ? <><span className="turn-player-name" style={{ color: winningPlayer.color }}>{winningPlayer.name}</span> wins!</> : <><span className="turn-player-name" style={{ color: currentPlayer.color }}>{currentPlayer.name}</span>'s turn</>}
            </h2>
            <div className="dice-action-row">
              <div
                className={`dice-face ${isRolling ? "is-rolling" : ""}`}
                role="img"
                aria-label={`Dice shows ${diceValue}`}
              >
                {(DICE_LAYOUT[diceValue] ?? []).map((dot, index) => (
                  <span key={index} className="dice-pip" style={{ gridColumn: dot.col, gridRow: dot.row }} />
                ))}
              </div>
              <button className="roll-button" type="button" onClick={() => void roll()} disabled={isBusy || winner !== null}>
                {isBusy ? "Rolling…" : winner !== null ? "Game over" : "Roll the dice"}
                <span aria-hidden="true">↗</span>
              </button>
            </div>
            <p className="game-message" role="status" aria-live="polite" aria-atomic="true">{message}</p>
            <button className="restart-button" type="button" onClick={() => restart()} disabled={isBusy}>
              <span aria-hidden="true">↻</span> Restart game
            </button>
          </section>

          <section className="setup-card" aria-labelledby="setup-heading">
            <div className="card-title-row">
              <div>
                <p className="section-kicker">MAKE IT A PARTY</p>
                <h2 id="setup-heading">Players</h2>
              </div>
              <span className="players-count">{playerCount} playing</span>
            </div>
            <div className="player-count-options" role="group" aria-label="Choose number of players">
              {[2, 3, 4].map((number) => (
                <button
                  key={number}
                  type="button"
                  aria-pressed={playerCount === number}
                  disabled={isBusy}
                  className={playerCount === number ? "count-button is-selected" : "count-button"}
                  onClick={() => restart(number)}
                >
                  {number}
                </button>
              ))}
            </div>
            <ul className="player-list">
              {PLAYER_DETAILS.slice(0, playerCount).map((player, index) => {
                const square = positions[index] ?? 0;
                const active = winner === null && turn === index;
                return (
                  <li key={player.name} className={`player-card ${active ? "is-active" : ""}`}>
                    <span className="player-marker" style={{ backgroundColor: player.color }}>{index + 1}</span>
                    <span className="player-card-copy">
                      <strong>{player.name}</strong>
                      <span>{active ? "Up next" : winner === index ? "Winner" : "Ready"}</span>
                    </span>
                    <span className="player-position">{square === 0 ? "Start" : square}</span>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="rules-card" aria-label="Quick rules">
            <p className="section-kicker">QUICK RULES</p>
            <p><span aria-hidden="true">✦</span> Roll a six and take another turn.</p>
            <p><span aria-hidden="true">◎</span> Land on 100 with an exact roll to win.</p>
          </section>
        </aside>
      </section>

      <footer className="page-footer">
        <span>One board. A hundred little surprises.</span>
        <span>Built for 2–4 players</span>
      </footer>
    </main>
  );
}