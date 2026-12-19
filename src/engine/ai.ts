import { Board, COLS, Difficulty, Move, PieceType, ROWS, Side } from './types';
import { applyMove, getAllLegalMoves, isInCheck, oppositeSide, sameMove } from './xiangqi';

export const PIECE_VALUES: Record<PieceType, number> = {
  K: 10000,
  R: 900,
  C: 450,
  H: 400,
  E: 200,
  A: 200,
  P: 100,
};

// Piece-square bonus tables from Red's perspective (row 0 = top/black baseline, row 9 = red baseline)
const PAWN_PST: number[][] = [
  [0, 3, 6, 9, 12, 9, 6, 3, 0],
  [18, 36, 56, 80, 120, 80, 56, 36, 18],
  [14, 26, 42, 60, 80, 60, 42, 26, 14],
  [10, 20, 30, 34, 40, 34, 30, 20, 10],
  [6, 12, 18, 18, 20, 18, 18, 12, 6],
  [2, 0, 8, 0, 8, 0, 8, 0, 2],
  [0, 0, -2, 0, 4, 0, -2, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0],
];

const HORSE_PST: number[][] = [
  [4, 8, 16, 12, 4, 12, 16, 8, 4],
  [4, 10, 28, 16, 8, 16, 28, 10, 4],
  [12, 14, 16, 20, 18, 20, 16, 14, 12],
  [8, 24, 18, 24, 20, 24, 18, 24, 8],
  [6, 16, 14, 18, 16, 18, 14, 16, 6],
  [4, 12, 16, 14, 12, 14, 16, 12, 4],
  [2, 6, 8, 6, 10, 6, 8, 6, 2],
  [4, 2, 8, 8, 4, 8, 8, 2, 4],
  [0, 2, 4, 4, -2, 4, 4, 2, 0],
  [0, -4, 0, 0, 0, 0, 0, -4, 0],
];

const CANNON_PST: number[][] = [
  [6, 4, 0, -10, -12, -10, 0, 4, 6],
  [2, 2, 0, -4, -14, -4, 0, 2, 2],
  [2, 2, 0, -10, -8, -10, 0, 2, 2],
  [0, 0, -2, 4, 10, 4, -2, 0, 0],
  [0, 0, 0, 2, 8, 2, 0, 0, 0],
  [-2, 0, 4, 2, 6, 2, 4, 0, -2],
  [0, 0, 0, 2, 4, 2, 0, 0, 0],
  [4, 0, 8, 6, 10, 6, 8, 0, 4],
  [0, 2, 4, 6, 6, 6, 4, 2, 0],
  [0, 0, 2, 6, 6, 6, 2, 0, 0],
];

const ROOK_PST: number[][] = [
  [14, 14, 12, 18, 16, 18, 12, 14, 14],
  [16, 20, 18, 24, 26, 24, 18, 20, 16],
  [12, 12, 12, 18, 18, 18, 12, 12, 12],
  [12, 18, 16, 22, 22, 22, 16, 18, 12],
  [12, 14, 12, 18, 18, 18, 12, 14, 12],
  [12, 16, 14, 20, 20, 20, 14, 16, 12],
  [6, 10, 8, 14, 14, 14, 8, 10, 6],
  [4, 8, 6, 14, 12, 14, 6, 8, 4],
  [8, 4, 8, 16, 8, 16, 8, 4, 8],
  [-2, 10, 6, 14, 12, 14, 6, 10, -2],
];

function getPositionalBonus(type: PieceType, row: number, col: number, side: Side): number {
  const r = side === 'r' ? row : 9 - row;
  switch (type) {
    case 'P':
      return PAWN_PST[r][col];
    case 'H':
      return HORSE_PST[r][col];
    case 'C':
      return CANNON_PST[r][col];
    case 'R':
      return ROOK_PST[r][col];
    default:
      return 0;
  }
}

export function evaluateBoard(board: Board, side: Side): number {
  let score = 0;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const p = board[r][c];
      if (!p) continue;
      const val = PIECE_VALUES[p.type] + getPositionalBonus(p.type, r, c, p.side);
      score += p.side === side ? val : -val;
    }
  }
  return score;
}

function scoreMoveOrder(board: Board, move: Move): number {
  let score = 0;
  if (move.captured) {
    const attacker = board[move.from.row][move.from.col];
    const victimVal = PIECE_VALUES[move.captured.type];
    const attackerVal = attacker ? PIECE_VALUES[attacker.type] : 100;
    score += victimVal * 10 - attackerVal;
  }
  return score;
}

export const MATE_SCORE = 50000;

interface SearchState {
  nodes: number;
  maxNodes: number;
}

function negamax(
  board: Board,
  depth: number,
  alpha: number,
  beta: number,
  side: Side,
  ply: number,
  state: SearchState
): number {
  state.nodes += 1;

  const moves = getAllLegalMoves(board, side);
  if (moves.length === 0) {
    // Both checkmate and stalemate (困毙) lose in Xiangqi; prefer direct checkmate slightly
    return isInCheck(board, side) ? -MATE_SCORE + ply : -MATE_SCORE + 50 + ply;
  }

  if (depth <= 0 || state.nodes >= state.maxNodes) {
    return evaluateBoard(board, side);
  }

  moves.sort((a, b) => scoreMoveOrder(board, b) - scoreMoveOrder(board, a));

  let best = -Infinity;
  for (const move of moves) {
    const next = applyMove(board, move);
    const val = -negamax(next, depth - 1, -beta, -alpha, oppositeSide(side), ply + 1, state);
    if (val > best) {
      best = val;
    }
    if (val > alpha) {
      alpha = val;
    }
    if (alpha >= beta) {
      break;
    }
  }
  return best;
}

export function chooseBestMove(
  board: Board,
  side: Side,
  difficulty: Difficulty = 'intermediate'
): { move: Move | null; score: number } {
  const moves = getAllLegalMoves(board, side);
  if (moves.length === 0) {
    return { move: null, score: -MATE_SCORE };
  }

  const depth = difficulty === 'beginner' ? 1 : difficulty === 'intermediate' ? 2 : 3;
  const maxNodes = difficulty === 'beginner' ? 500 : difficulty === 'intermediate' ? 4000 : 18000;

  moves.sort((a, b) => scoreMoveOrder(board, b) - scoreMoveOrder(board, a));

  const scored: { move: Move; score: number }[] = [];
  const state: SearchState = { nodes: 0, maxNodes };

  let alpha = -Infinity;
  const beta = Infinity;

  for (const move of moves) {
    const next = applyMove(board, move);
    let val = -negamax(next, depth - 1, -beta, -alpha, oppositeSide(side), 1, state);
    // Slight preference for delivering check in equal positions
    if (isInCheck(next, oppositeSide(side)) && val < MATE_SCORE - 100) {
      val += 15;
    }
    scored.push({ move, score: val });
    if (val > alpha && difficulty !== 'beginner') {
      alpha = val;
    }
  }

  scored.sort((a, b) => b.score - a.score);

  if (difficulty === 'beginner' && scored.length > 1) {
    // Pick among top 3 moves within 120 points of best so beginners have a fair game
    const bestScore = scored[0].score;
    const candidates = scored.slice(0, 3).filter((s) => bestScore - s.score <= 120);
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    return { move: chosen.move, score: chosen.score };
  }

  return { move: scored[0].move, score: scored[0].score };
}

export interface MovePositionAnalysis {
  bestMove: Move | null;
  bestScore: number;
  playedScore: number;
}

/**
 * Evaluates a position to find the best move and scores the actually played move
 * on the same search depth so centipawn loss can be accurately computed.
 */
export function analyzeMoveInPosition(
  board: Board,
  side: Side,
  playedMove: Move,
  depth = 2,
  maxNodes = 3200
): MovePositionAnalysis {
  const moves = getAllLegalMoves(board, side);
  if (moves.length === 0) {
    return { bestMove: null, bestScore: -MATE_SCORE, playedScore: -MATE_SCORE };
  }

  moves.sort((a, b) => scoreMoveOrder(board, b) - scoreMoveOrder(board, a));

  const state: SearchState = { nodes: 0, maxNodes };
  let alpha = -Infinity;
  const beta = Infinity;
  let bestMove: Move = moves[0];
  let bestScore = -Infinity;

  for (const move of moves) {
    const next = applyMove(board, move);
    const val = -negamax(next, depth - 1, -beta, -alpha, oppositeSide(side), 1, state);
    if (val > bestScore) {
      bestScore = val;
      bestMove = move;
    }
    if (val > alpha) {
      alpha = val;
    }
  }

  let playedScore: number;
  if (sameMove(playedMove, bestMove)) {
    playedScore = bestScore;
  } else {
    const playedNext = applyMove(board, playedMove);
    const playedState: SearchState = {
      nodes: 0,
      maxNodes: Math.max(1200, Math.floor(maxNodes * 0.6)),
    };
    playedScore = -negamax(
      playedNext,
      depth - 1,
      -Infinity,
      Infinity,
      oppositeSide(side),
      1,
      playedState
    );
    // Ensure bestScore is at least playedScore if node budget differed slightly
    if (playedScore > bestScore) {
      bestScore = playedScore;
      bestMove = playedMove;
    }
  }

  return { bestMove, bestScore, playedScore };
}
