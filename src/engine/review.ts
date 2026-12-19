import { analyzeMoveInPosition, evaluateBoard, MATE_SCORE, PIECE_VALUES } from './ai';
import { Board, Move, PIECE_LABELS, Side } from './types';
import {
  applyMove,
  formatMoveChinese,
  getGameStatus,
  isInCheck,
  oppositeSide,
  sameMove,
} from './xiangqi';

export type MoveRating =
  | 'brilliant'
  | 'best'
  | 'good'
  | 'inaccuracy'
  | 'mistake'
  | 'blunder';

export interface RatingMeta {
  rating: MoveRating;
  label: string;
  symbol: string;
  color: string;
  bg: string;
}

export const RATING_META: Record<MoveRating, RatingMeta> = {
  brilliant: {
    rating: 'brilliant',
    label: '妙手',
    symbol: '!!',
    color: '#0e7490',
    bg: '#ecfeff',
  },
  best: {
    rating: 'best',
    label: '最佳',
    symbol: '★',
    color: '#15803d',
    bg: '#f0fdf4',
  },
  good: {
    rating: 'good',
    label: '不错',
    symbol: '✓',
    color: '#2563eb',
    bg: '#eff6ff',
  },
  inaccuracy: {
    rating: 'inaccuracy',
    label: '缓手',
    symbol: '?!',
    color: '#b45309',
    bg: '#fffbeb',
  },
  mistake: {
    rating: 'mistake',
    label: '失误',
    symbol: '?',
    color: '#c2410c',
    bg: '#fff7ed',
  },
  blunder: {
    rating: 'blunder',
    label: '大漏',
    symbol: '??',
    color: '#b91c1c',
    bg: '#fef2f2',
  },
};

export interface ReviewInputEntry {
  boardBefore: Board;
  boardAfter: Board;
  move: Move;
  notation: string;
  side: Side;
}

export interface ReviewedMove {
  ply: number;
  side: Side;
  move: Move;
  notation: string;
  boardBefore: Board;
  boardAfter: Board;
  bestMove: Move | null;
  bestNotation: string | null;
  bestScore: number;
  playedScore: number;
  evalAfterRed: number;
  cpLoss: number;
  rating: MoveRating;
  comment: string;
}

export interface StudyRecommendation {
  tab: 'openings' | 'middlegame' | 'puzzles';
  title: string;
  reason: string;
}

export interface GameReviewSummary {
  moves: ReviewedMove[];
  playerSide: Side;
  playerAccuracy: number;
  aiAccuracy: number;
  playerCounts: Record<MoveRating, number>;
  keyMoments: ReviewedMove[];
  recommendations: StudyRecommendation[];
}

const MATE_THRESHOLD = MATE_SCORE - 1000;

function isWinningMate(score: number): boolean {
  return score >= MATE_THRESHOLD;
}

function isLosingMate(score: number): boolean {
  return score <= -MATE_THRESHOLD;
}

function classifyMove(
  boardBefore: Board,
  boardAfter: Board,
  move: Move,
  side: Side,
  bestMove: Move | null,
  bestScore: number,
  playedScore: number
): { rating: MoveRating; cpLoss: number; missedMate: boolean; walkedIntoMate: boolean } {
  const opp = oppositeSide(side);
  const deliversMate = getGameStatus(boardAfter, opp) === 'checkmate';
  if (deliversMate) {
    return { rating: 'brilliant', cpLoss: 0, missedMate: false, walkedIntoMate: false };
  }

  const missedMate = isWinningMate(bestScore) && !isWinningMate(playedScore);
  const walkedIntoMate = !isLosingMate(bestScore) && isLosingMate(playedScore);

  if (missedMate || walkedIntoMate) {
    return {
      rating: 'blunder',
      cpLoss: 500,
      missedMate,
      walkedIntoMate,
    };
  }

  const cpLoss = Math.max(0, bestScore - playedScore);
  const isBestMove = bestMove !== null && sameMove(move, bestMove);

  if (isBestMove || cpLoss <= 20) {
    const staticBefore = evaluateBoard(boardBefore, side);
    const givesCheck = isInCheck(boardAfter, opp);
    const bigTacticalGain = playedScore - staticBefore >= 260 && playedScore >= 200;
    if (isBestMove && (bigTacticalGain || (givesCheck && playedScore >= 300))) {
      return { rating: 'brilliant', cpLoss, missedMate: false, walkedIntoMate: false };
    }
    return { rating: 'best', cpLoss, missedMate: false, walkedIntoMate: false };
  }

  if (cpLoss <= 65) {
    return { rating: 'good', cpLoss, missedMate: false, walkedIntoMate: false };
  }
  if (cpLoss <= 145) {
    return { rating: 'inaccuracy', cpLoss, missedMate: false, walkedIntoMate: false };
  }
  if (cpLoss <= 280) {
    return { rating: 'mistake', cpLoss, missedMate: false, walkedIntoMate: false };
  }
  return { rating: 'blunder', cpLoss, missedMate: false, walkedIntoMate: false };
}

function buildMoveComment(
  entry: ReviewInputEntry,
  rating: MoveRating,
  cpLoss: number,
  bestNotation: string | null,
  missedMate: boolean,
  walkedIntoMate: boolean
): string {
  const opp = oppositeSide(entry.side);
  const oppStatus = getGameStatus(entry.boardAfter, opp);
  if (oppStatus === 'checkmate') {
    return '一锤定音！直接将死对方，精彩绝杀！';
  }
  if (oppStatus === 'stalemate') {
    return '困毙获胜！封死对方全部走法。';
  }

  if (missedMate) {
    return bestNotation
      ? `错失绝杀机会！此时改走「${bestNotation}」即可形成必杀。`
      : '错失绝杀机会，请留意对手九宫破绽。';
  }
  if (walkedIntoMate) {
    return bestNotation
      ? `致命漏着！此步会让对手形成杀棋，应走「${bestNotation}」解围。`
      : '致命漏着，忽略了对手的杀棋威胁。';
  }

  const captured = entry.move.captured;
  const capturedName = captured ? PIECE_LABELS[captured.side][captured.type] : null;
  const givesCheck = isInCheck(entry.boardAfter, opp);
  const pawnUnits = Math.max(0.5, Math.round((cpLoss / 100) * 10) / 10);

  switch (rating) {
    case 'brilliant':
      if (capturedName && PIECE_VALUES[captured!.type] >= 400) {
        return `妙手！精准吃掉对方「${capturedName}」，一举确立优势。`;
      }
      if (givesCheck) {
        return '妙手！犀利将军抢占先手，攻势凌厉。';
      }
      return '妙手！在关键局面走出最具威力的强着。';
    case 'best':
      if (capturedName && PIECE_VALUES[captured!.type] >= 400) {
        return `最佳着法！果断吃掉对方「${capturedName}」。`;
      }
      if (givesCheck) {
        return '最佳着法！主动将军，掌握局面主动权。';
      }
      return '最佳着法！与引擎推荐完全一致，行棋精准。';
    case 'good':
      return bestNotation && bestNotation !== entry.notation
        ? `稳健实用。若想更积极，也可考虑「${bestNotation}」。`
        : '稳健实用，局面保持良好。';
    case 'inaccuracy':
      return bestNotation
        ? `略显缓手（约亏 ${pawnUnits} 兵）。推荐走「${bestNotation}」，行棋更紧凑。`
        : `略显缓手（约亏 ${pawnUnits} 兵），子力效率还有提升空间。`;
    case 'mistake':
      return bestNotation
        ? `出现失误（约亏 ${pawnUnits} 兵），让出局面优势。建议改走「${bestNotation}」。`
        : `出现失误（约亏 ${pawnUnits} 兵），注意保护己方子力与要道。`;
    case 'blunder':
      return bestNotation
        ? `严重大漏（约亏 ${pawnUnits} 兵），可能丢子或陷入被动！推荐走「${bestNotation}」。`
        : `严重大漏（约亏 ${pawnUnits} 兵），落子前建议先检查对手反击。`;
  }
}

export function reviewSingleMove(
  entry: ReviewInputEntry,
  ply: number,
  depth = 2
): ReviewedMove {
  const { bestMove, bestScore, playedScore } = analyzeMoveInPosition(
    entry.boardBefore,
    entry.side,
    entry.move,
    depth
  );

  const bestNotation = bestMove ? formatMoveChinese(entry.boardBefore, bestMove) : null;
  const { rating, cpLoss, missedMate, walkedIntoMate } = classifyMove(
    entry.boardBefore,
    entry.boardAfter,
    entry.move,
    entry.side,
    bestMove,
    bestScore,
    playedScore
  );

  const comment = buildMoveComment(
    entry,
    rating,
    cpLoss,
    bestNotation,
    missedMate,
    walkedIntoMate
  );

  // Convert playedScore (mover's perspective) to Red's perspective for eval bar / graph
  const clampedScore = Math.max(-1500, Math.min(1500, playedScore));
  const evalAfterRed = entry.side === 'r' ? clampedScore : -clampedScore;

  return {
    ply,
    side: entry.side,
    move: entry.move,
    notation: entry.notation,
    boardBefore: entry.boardBefore,
    boardAfter: entry.boardAfter,
    bestMove,
    bestNotation,
    bestScore,
    playedScore,
    evalAfterRed,
    cpLoss,
    rating,
    comment,
  };
}

function computeAccuracy(moves: ReviewedMove[]): number {
  if (moves.length === 0) return 100;
  let total = 0;
  for (const m of moves) {
    // Per-move accuracy curve: 0 loss -> 100%, 50 -> 82%, 150 -> 55%, 300 -> 30%, 500 -> 14%
    const acc = 100 * Math.exp(-0.004 * Math.min(m.cpLoss, 800));
    total += acc;
  }
  return Math.max(0, Math.min(100, Math.round(total / moves.length)));
}

export function summarizeGameReview(
  reviewedMoves: ReviewedMove[],
  playerSide: Side
): GameReviewSummary {
  const playerMoves = reviewedMoves.filter((m) => m.side === playerSide);
  const aiMoves = reviewedMoves.filter((m) => m.side !== playerSide);

  const playerCounts: Record<MoveRating, number> = {
    brilliant: 0,
    best: 0,
    good: 0,
    inaccuracy: 0,
    mistake: 0,
    blunder: 0,
  };

  for (const m of playerMoves) {
    playerCounts[m.rating] += 1;
  }

  const keyMoments = [...playerMoves]
    .filter((m) => m.rating === 'blunder' || m.rating === 'mistake' || m.rating === 'inaccuracy')
    .sort((a, b) => b.cpLoss - a.cpLoss)
    .slice(0, 3);

  const recommendations: StudyRecommendation[] = [];
  const openingMistakes = playerMoves.filter(
    (m) => m.ply <= 10 && (m.rating === 'inaccuracy' || m.rating === 'mistake' || m.rating === 'blunder')
  );
  const middlegameBlunders = playerMoves.filter(
    (m) => m.ply > 10 && (m.rating === 'mistake' || m.rating === 'blunder')
  );
  const missedMateCount = playerMoves.filter((m) => m.comment.includes('错失绝杀')).length;

  if (missedMateCount > 0) {
    recommendations.push({
      tab: 'puzzles',
      title: '强化杀法练习',
      reason: `本局错失了 ${missedMateCount} 次绝杀机会，建议多练基本杀法培养杀棋敏锐度。`,
    });
  }
  if (openingMistakes.length >= 2) {
    recommendations.push({
      tab: 'openings',
      title: '巩固常见开局',
      reason: `前 10 步出现 ${openingMistakes.length} 次缓手或失误，熟悉定式可更快出子占优。`,
    });
  }
  if (middlegameBlunders.length >= 1) {
    recommendations.push({
      tab: 'middlegame',
      title: '提升中局战术',
      reason: `中后盘出现 ${middlegameBlunders.length} 次较大失误，练习牵制与闪击可减少丢子。`,
    });
  }
  if (recommendations.length === 0) {
    recommendations.push({
      tab: 'puzzles',
      title: '继续挑战杀法',
      reason: '本局发挥稳健！可前往杀法练习挑战更高难度的连将杀局。',
    });
  }

  return {
    moves: reviewedMoves,
    playerSide,
    playerAccuracy: computeAccuracy(playerMoves),
    aiAccuracy: computeAccuracy(aiMoves),
    playerCounts,
    keyMoments,
    recommendations,
  };
}

export function reviewGame(
  history: ReviewInputEntry[],
  playerSide: Side,
  depth = 2
): GameReviewSummary {
  const reviewed = history.map((entry, idx) => reviewSingleMove(entry, idx + 1, depth));
  return summarizeGameReview(reviewed, playerSide);
}

/**
 * Generates a concise Chinese coaching explanation for a suggested hint move.
 */
export function explainHintMove(board: Board, move: Move, side: Side): string {
  const notation = formatMoveChinese(board, move);
  const next = applyMove(board, move);
  const opp = oppositeSide(side);
  const status = getGameStatus(next, opp);

  if (status === 'checkmate') {
    return `建议「${notation}」：直接绝杀！`;
  }
  if (isInCheck(next, opp)) {
    return `建议「${notation}」：主动将军，争取先手。`;
  }
  if (move.captured) {
    const capName = PIECE_LABELS[move.captured.side][move.captured.type];
    return `建议「${notation}」：吃掉对方「${capName}」，扩大子力优势。`;
  }
  const piece = board[move.from.row][move.from.col];
  if (piece?.type === 'R' && (move.to.col === 3 || move.to.col === 4 || move.to.col === 5)) {
    return `建议「${notation}」：车占肋道或中路，控制关键线路。`;
  }
  if (piece?.type === 'C' && move.to.col === 4) {
    return `建议「${notation}」：架起中炮，瞄准中兵与对方中路。`;
  }
  if (piece?.type === 'H') {
    return `建议「${notation}」：跳马出动，增强河口与中盘控制。`;
  }
  if (piece?.type === 'P') {
    const crossedRiver = side === 'r' ? move.to.row <= 4 : move.to.row >= 5;
    if (crossedRiver) {
      return `建议「${notation}」：兵卒过河，扩大进攻空间。`;
    }
  }
  return `建议「${notation}」：改善子力位置，稳固攻防结构。`;
}

/**
 * Returns material balance in pawn units (positive = Red ahead, negative = Black ahead).
 */
export function getMaterialBalance(board: Board): number {
  let redTotal = 0;
  let blackTotal = 0;
  for (let r = 0; r < board.length; r++) {
    for (let c = 0; c < board[r].length; c++) {
      const p = board[r][c];
      if (!p || p.type === 'K') continue;
      if (p.side === 'r') redTotal += PIECE_VALUES[p.type];
      else blackTotal += PIECE_VALUES[p.type];
    }
  }
  return Math.round(((redTotal - blackTotal) / 100) * 10) / 10;
}
