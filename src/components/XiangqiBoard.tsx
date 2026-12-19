import React from 'react';
import { Board, COLS, Move, PIECE_LABELS, Pos, ROWS } from '../engine/types';
import { samePos } from '../engine/xiangqi';

export interface BoardMoveBadge {
  pos: Pos;
  symbol: string;
  color: string;
}

interface XiangqiBoardProps {
  board: Board;
  selectedPos: Pos | null;
  legalMoves: Move[];
  lastMove?: Move | null;
  hintMove?: Move | null;
  checkKingPos?: Pos | null;
  moveBadge?: BoardMoveBadge | null;
  flipped?: boolean;
  showLegalMoves?: boolean;
  interactive?: boolean;
  onSquareClick?: (pos: Pos) => void;
}

const CELL = 64;
const PAD_X = 56;
const PAD_Y = 58;
const BOARD_W = (COLS - 1) * CELL;
const BOARD_H = (ROWS - 1) * CELL;
const SVG_W = BOARD_W + PAD_X * 2;
const SVG_H = BOARD_H + PAD_Y * 2;

const STAR_POSITIONS: Pos[] = [
  { row: 2, col: 1 },
  { row: 2, col: 7 },
  { row: 7, col: 1 },
  { row: 7, col: 7 },
  { row: 3, col: 0 },
  { row: 3, col: 2 },
  { row: 3, col: 4 },
  { row: 3, col: 6 },
  { row: 3, col: 8 },
  { row: 6, col: 0 },
  { row: 6, col: 2 },
  { row: 6, col: 4 },
  { row: 6, col: 6 },
  { row: 6, col: 8 },
];

const RED_FILES = ['九', '八', '七', '六', '五', '四', '三', '二', '一'];
const BLACK_FILES = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

function toXY(pos: Pos, flipped: boolean): { x: number; y: number } {
  const displayCol = flipped ? COLS - 1 - pos.col : pos.col;
  const displayRow = flipped ? ROWS - 1 - pos.row : pos.row;
  return {
    x: PAD_X + displayCol * CELL,
    y: PAD_Y + displayRow * CELL,
  };
}

function renderStarMark(x: number, y: number, col: number, key: string) {
  const g = 6;
  const len = 10;
  const segs: string[] = [];

  // Left corners
  if (col > 0) {
    segs.push(`M ${x - g - len} ${y - g} H ${x - g} V ${y - g - len}`);
    segs.push(`M ${x - g - len} ${y + g} H ${x - g} V ${y + g + len}`);
  }
  // Right corners
  if (col < COLS - 1) {
    segs.push(`M ${x + g + len} ${y - g} H ${x + g} V ${y - g - len}`);
    segs.push(`M ${x + g + len} ${y + g} H ${x + g} V ${y + g + len}`);
  }

  return (
    <path
      key={key}
      d={segs.join(' ')}
      fill="none"
      stroke="#6e4726"
      strokeWidth={1.6}
      strokeLinecap="square"
    />
  );
}

export const XiangqiBoard: React.FC<XiangqiBoardProps> = ({
  board,
  selectedPos,
  legalMoves,
  lastMove,
  hintMove,
  checkKingPos,
  moveBadge,
  flipped = false,
  showLegalMoves = true,
  interactive = true,
  onSquareClick,
}) => {
  const topLabels = flipped ? [...RED_FILES].reverse() : BLACK_FILES;
  const bottomLabels = flipped ? [...BLACK_FILES].reverse() : RED_FILES;

  const legalTargetMap = new Map<string, Move>();
  if (showLegalMoves) {
    for (const m of legalMoves) {
      legalTargetMap.set(`${m.to.row},${m.to.col}`, m);
    }
  }

  const hintFromXY = hintMove ? toXY(hintMove.from, flipped) : null;
  const hintToXY = hintMove ? toXY(hintMove.to, flipped) : null;
  const badgeXY = moveBadge ? toXY(moveBadge.pos, flipped) : null;

  return (
    <div className="board-shell">
      <svg
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        className="xiangqi-svg"
        role="img"
        aria-label="中国象棋棋盘"
      >
        <defs>
          <linearGradient id="boardBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f5e3be" />
            <stop offset="50%" stopColor="#efd5a3" />
            <stop offset="100%" stopColor="#e5c387" />
          </linearGradient>
          <radialGradient id="pieceWood" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#fffaf0" />
            <stop offset="65%" stopColor="#f4e0b8" />
            <stop offset="100%" stopColor="#d8b57c" />
          </radialGradient>
          <marker
            id="hintArrow"
            markerWidth="8"
            markerHeight="8"
            refX="6"
            refY="4"
            orient="auto"
          >
            <path d="M 0 1 L 7 4 L 0 7 z" fill="#15803d" />
          </marker>
        </defs>

        {/* Board wood background */}
        <rect
          x={8}
          y={8}
          width={SVG_W - 16}
          height={SVG_H - 16}
          rx={14}
          fill="url(#boardBg)"
          stroke="#7c4d25"
          strokeWidth={3}
        />

        {/* Outer decorative border */}
        <rect
          x={PAD_X - 8}
          y={PAD_Y - 8}
          width={BOARD_W + 16}
          height={BOARD_H + 16}
          fill="none"
          stroke="#6b4220"
          strokeWidth={2.5}
        />

        {/* Coordinate labels */}
        {topLabels.map((label, idx) => (
          <text
            key={`top-${idx}`}
            x={PAD_X + idx * CELL}
            y={30}
            textAnchor="middle"
            className="board-coord"
          >
            {label}
          </text>
        ))}
        {bottomLabels.map((label, idx) => (
          <text
            key={`bot-${idx}`}
            x={PAD_X + idx * CELL}
            y={SVG_H - 18}
            textAnchor="middle"
            className="board-coord"
          >
            {label}
          </text>
        ))}

        {/* Horizontal grid lines */}
        {Array.from({ length: ROWS }, (_, r) => (
          <line
            key={`h-${r}`}
            x1={PAD_X}
            y1={PAD_Y + r * CELL}
            x2={PAD_X + BOARD_W}
            y2={PAD_Y + r * CELL}
            stroke="#6e4726"
            strokeWidth={r === 0 || r === ROWS - 1 ? 2 : 1.4}
          />
        ))}

        {/* Vertical grid lines (split across river except edges) */}
        {Array.from({ length: COLS }, (_, c) => {
          const x = PAD_X + c * CELL;
          if (c === 0 || c === COLS - 1) {
            return (
              <line
                key={`v-${c}`}
                x1={x}
                y1={PAD_Y}
                x2={x}
                y2={PAD_Y + BOARD_H}
                stroke="#6e4726"
                strokeWidth={2}
              />
            );
          }
          return (
            <g key={`v-${c}`}>
              <line
                x1={x}
                y1={PAD_Y}
                x2={x}
                y2={PAD_Y + 4 * CELL}
                stroke="#6e4726"
                strokeWidth={1.4}
              />
              <line
                x1={x}
                y1={PAD_Y + 5 * CELL}
                x2={x}
                y2={PAD_Y + BOARD_H}
                stroke="#6e4726"
                strokeWidth={1.4}
              />
            </g>
          );
        })}

        {/* Palace diagonals */}
        <line
          x1={PAD_X + 3 * CELL}
          y1={PAD_Y}
          x2={PAD_X + 5 * CELL}
          y2={PAD_Y + 2 * CELL}
          stroke="#6e4726"
          strokeWidth={1.4}
        />
        <line
          x1={PAD_X + 5 * CELL}
          y1={PAD_Y}
          x2={PAD_X + 3 * CELL}
          y2={PAD_Y + 2 * CELL}
          stroke="#6e4726"
          strokeWidth={1.4}
        />
        <line
          x1={PAD_X + 3 * CELL}
          y1={PAD_Y + 7 * CELL}
          x2={PAD_X + 5 * CELL}
          y2={PAD_Y + 9 * CELL}
          stroke="#6e4726"
          strokeWidth={1.4}
        />
        <line
          x1={PAD_X + 5 * CELL}
          y1={PAD_Y + 7 * CELL}
          x2={PAD_X + 3 * CELL}
          y2={PAD_Y + 9 * CELL}
          stroke="#6e4726"
          strokeWidth={1.4}
        />

        {/* Star markers */}
        {STAR_POSITIONS.map((pos) => {
          const { x, y } = toXY(pos, flipped);
          const displayCol = flipped ? COLS - 1 - pos.col : pos.col;
          return renderStarMark(x, y, displayCol, `star-${pos.row}-${pos.col}`);
        })}

        {/* River text */}
        <text
          x={PAD_X + 2 * CELL}
          y={PAD_Y + 4.5 * CELL + 10}
          textAnchor="middle"
          className="river-text"
        >
          楚 河
        </text>
        <text
          x={PAD_X + 6 * CELL}
          y={PAD_Y + 4.5 * CELL + 10}
          textAnchor="middle"
          className="river-text"
        >
          汉 界
        </text>

        {/* Last move highlight */}
        {lastMove && (
          <g>
            {[lastMove.from, lastMove.to].map((pos, idx) => {
              const { x, y } = toXY(pos, flipped);
              return (
                <rect
                  key={`last-${idx}`}
                  x={x - 27}
                  y={y - 27}
                  width={54}
                  height={54}
                  rx={10}
                  fill="rgba(217, 119, 6, 0.14)"
                  stroke="#d97706"
                  strokeWidth={2}
                  strokeDasharray={idx === 0 ? '5 4' : undefined}
                />
              );
            })}
          </g>
        )}

        {/* Hint arrow */}
        {hintFromXY && hintToXY && (
          <g className="hint-layer">
            <line
              x1={hintFromXY.x}
              y1={hintFromXY.y}
              x2={hintToXY.x}
              y2={hintToXY.y}
              stroke="#15803d"
              strokeWidth={4}
              strokeDasharray="8 5"
              markerEnd="url(#hintArrow)"
              opacity={0.85}
            />
            <circle
              cx={hintFromXY.x}
              cy={hintFromXY.y}
              r={27}
              fill="none"
              stroke="#15803d"
              strokeWidth={3}
            />
          </g>
        )}

        {/* Interactive squares & pieces */}
        {Array.from({ length: ROWS }, (_, r) =>
          Array.from({ length: COLS }, (_, c) => {
            const pos: Pos = { row: r, col: c };
            const piece = board[r][c];
            const { x, y } = toXY(pos, flipped);
            const isSelected = samePos(selectedPos, pos);
            const legalMove = legalTargetMap.get(`${r},${c}`);
            const isCheckedKing = samePos(checkKingPos, pos);

            return (
              <g
                key={`cell-${r}-${c}`}
                className={interactive ? 'board-cell interactive' : 'board-cell'}
                onClick={() => interactive && onSquareClick?.(pos)}
              >
                {/* Invisible hit target */}
                <circle cx={x} cy={y} r={28} fill="transparent" />

                {/* Legal empty target indicator */}
                {legalMove && !piece && (
                  <circle
                    cx={x}
                    cy={y}
                    r={9}
                    fill="rgba(21, 128, 61, 0.78)"
                    stroke="#f0fdf4"
                    strokeWidth={2}
                  />
                )}

                {/* Piece */}
                {piece && (
                  <g
                    transform={isSelected ? `translate(${x}, ${y - 3})` : `translate(${x}, ${y})`}
                    className="piece-group"
                  >
                    {isCheckedKing && (
                      <circle
                        cx={0}
                        cy={0}
                        r={29}
                        fill="none"
                        stroke="#dc2626"
                        strokeWidth={3.5}
                        className="check-ring"
                      />
                    )}
                    {isSelected && (
                      <circle
                        cx={0}
                        cy={0}
                        r={29}
                        fill="none"
                        stroke="#d97706"
                        strokeWidth={3.5}
                      />
                    )}
                    <circle
                      cx={0}
                      cy={2}
                      r={24.5}
                      fill="rgba(68, 40, 15, 0.24)"
                    />
                    <circle
                      cx={0}
                      cy={0}
                      r={24.5}
                      fill="url(#pieceWood)"
                      stroke={piece.side === 'r' ? '#b91c1c' : '#1f2937'}
                      strokeWidth={2.2}
                    />
                    <circle
                      cx={0}
                      cy={0}
                      r={20.5}
                      fill="none"
                      stroke={piece.side === 'r' ? '#dc2626' : '#374151'}
                      strokeWidth={1.1}
                      opacity={0.75}
                    />
                    <text
                      x={0}
                      y={9}
                      textAnchor="middle"
                      className={
                        piece.side === 'r' ? 'piece-label red' : 'piece-label black'
                      }
                    >
                      {PIECE_LABELS[piece.side][piece.type]}
                    </text>
                  </g>
                )}

                {/* Capture target ring */}
                {legalMove && piece && (
                  <circle
                    cx={x}
                    cy={y}
                    r={27}
                    fill="none"
                    stroke="#15803d"
                    strokeWidth={3.2}
                    strokeDasharray="6 4"
                  />
                )}
              </g>
            );
          })
        )}

        {/* Move rating badge (post-game review) */}
        {moveBadge && badgeXY && (
          <g
            transform={`translate(${badgeXY.x + 19}, ${badgeXY.y - 19})`}
            style={{ pointerEvents: 'none' }}
          >
            <circle
              cx={0}
              cy={0}
              r={13}
              fill={moveBadge.color}
              stroke="#fffdf8"
              strokeWidth={2.2}
            />
            <text
              x={0}
              y={4.5}
              textAnchor="middle"
              fill="#ffffff"
              fontSize={moveBadge.symbol.length > 1 ? 11.5 : 13}
              fontWeight={800}
              fontFamily="system-ui, -apple-system, sans-serif"
            >
              {moveBadge.symbol}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
};
