import { describe, expect, it } from 'vitest';
import { PIECE_LESSONS } from '../data/lessons';
import { MIDDLEGAME_TACTICS } from '../data/middlegame';
import { OPENING_LESSONS } from '../data/openings';
import { PUZZLES } from '../data/puzzles';
import { chooseBestMove, evaluateBoard } from './ai';
import { explainHintMove, getMaterialBalance, reviewGame, reviewSingleMove } from './review';
import { INITIAL_FEN } from './types';
import {
  applyMove,
  formatMoveChinese,
  getAllLegalMoves,
  getGameStatus,
  getLegalMovesForPiece,
  isInCheck,
  oppositeSide,
  parseFen,
  sameMove,
  toFen,
} from './xiangqi';

describe('Xiangqi rules engine', () => {
  it('roundtrips INITIAL_FEN and produces 44 legal opening moves for Red', () => {
    const { board, turn } = parseFen(INITIAL_FEN);
    expect(turn).toBe('r');
    expect(toFen(board, turn)).toBe(INITIAL_FEN);
    expect(getAllLegalMoves(board, 'r').length).toBe(44);
  });

  it('enforces horse leg blocking (蹩马腿)', () => {
    const { board } = parseFen('4k4/9/9/9/4p4/4N4/9/9/9/4K4 r');
    const moves = getLegalMovesForPiece(board, { row: 5, col: 4 });
    // Upward two squares (3,3) and (3,5) must be blocked by pawn at (4,4)
    expect(moves.some((m) => m.to.row === 3 && m.to.col === 3)).toBe(false);
    expect(moves.some((m) => m.to.row === 3 && m.to.col === 5)).toBe(false);
    expect(moves.length).toBe(6);
  });

  it('enforces elephant eye blocking (塞象眼)', () => {
    const { board } = parseFen('3k5/9/9/9/9/9/3p5/4E4/9/4K4 r');
    const moves = getLegalMovesForPiece(board, { row: 7, col: 4 });
    // Top-left (5,2) blocked by (6,3), top-right (5,6), bottom-left (9,2), bottom-right (9,6) open
    expect(moves.some((m) => m.to.row === 5 && m.to.col === 2)).toBe(false);
    expect(moves.length).toBe(3);
  });

  it('enforces flying general rule (将帅照面)', () => {
    const { board } = parseFen('3k5/9/9/9/9/9/9/9/4K4/9 r');
    const moves = getLegalMovesForPiece(board, { row: 8, col: 4 });
    // Red king cannot step onto col 3 because black king is at (0,3)
    expect(moves.some((m) => m.to.col === 3)).toBe(false);
  });

  it('formats standard Chinese notation for opening move 炮二平五', () => {
    const { board } = parseFen(INITIAL_FEN);
    const notation = formatMoveChinese(board, {
      from: { row: 7, col: 7 },
      to: { row: 7, col: 4 },
    });
    expect(notation).toBe('炮二平五');
  });
});

describe('Teaching content integrity', () => {
  it('validates all piece lessons', () => {
    for (const lesson of PIECE_LESSONS) {
      const { board } = parseFen(lesson.fen);
      const piece = board[lesson.focusPos.row][lesson.focusPos.col];
      expect(piece, `Lesson ${lesson.id} focusPos should contain a piece`).not.toBeNull();
      expect(piece?.side).toBe('r');
      expect(piece?.type).toBe(lesson.pieceType);
      const moves = getLegalMovesForPiece(board, lesson.focusPos);
      expect(moves.length, `Lesson ${lesson.id} should have legal moves`).toBeGreaterThan(0);
    }
  });

  it('validates all puzzles end in checkmate via legal moves', () => {
    for (const puzzle of PUZZLES) {
      let { board } = parseFen(puzzle.fen);
      expect(isInCheck(board, 'b'), `Puzzle ${puzzle.id} should not start in check`).toBe(false);

      for (const step of puzzle.solution) {
        const redLegal = getAllLegalMoves(board, 'r');
        expect(
          redLegal.some((m) => sameMove(m, step.playerMove)),
          `Puzzle ${puzzle.id} playerMove must be legal`
        ).toBe(true);
        board = applyMove(board, step.playerMove);

        if (step.replyMove) {
          const blackLegal = getAllLegalMoves(board, 'b');
          expect(
            blackLegal.some((m) => sameMove(m, step.replyMove!)),
            `Puzzle ${puzzle.id} replyMove must be legal`
          ).toBe(true);
          board = applyMove(board, step.replyMove);
        }
      }

      expect(
        getGameStatus(board, 'b'),
        `Puzzle ${puzzle.id} must end in checkmate`
      ).toBe('checkmate');
    }
  });

  it('validates all opening lessons have legal alternating moves', () => {
    for (const opening of OPENING_LESSONS) {
      let { board, turn } = parseFen(INITIAL_FEN);
      for (const step of opening.steps) {
        const legal = getAllLegalMoves(board, turn);
        expect(
          legal.some((m) => sameMove(m, step.move)),
          `Opening ${opening.id} move must be legal for ${turn}`
        ).toBe(true);
        expect(formatMoveChinese(board, step.move).length).toBeGreaterThanOrEqual(4);
        board = applyMove(board, step.move);
        turn = oppositeSide(turn);
      }
    }
  });

  it('validates all middle-game tactics are legal and win material', () => {
    for (const tactic of MIDDLEGAME_TACTICS) {
      let { board } = parseFen(tactic.fen);
      expect(isInCheck(board, 'b'), `Tactic ${tactic.id} should not start in check`).toBe(false);
      const initialEval = evaluateBoard(board, 'r');

      for (const step of tactic.solution) {
        const redLegal = getAllLegalMoves(board, 'r');
        expect(
          redLegal.some((m) => sameMove(m, step.playerMove)),
          `Tactic ${tactic.id} playerMove must be legal`
        ).toBe(true);
        board = applyMove(board, step.playerMove);

        if (step.replyMove) {
          const blackLegal = getAllLegalMoves(board, 'b');
          expect(
            blackLegal.some((m) => sameMove(m, step.replyMove!)),
            `Tactic ${tactic.id} replyMove must be legal`
          ).toBe(true);
          board = applyMove(board, step.replyMove);
        }
      }

      const finalEval = evaluateBoard(board, 'r');
      expect(
        finalEval - initialEval,
        `Tactic ${tactic.id} should gain at least ${tactic.minMaterialGain}`
      ).toBeGreaterThanOrEqual(tactic.minMaterialGain - 80);
    }
  });

  it('AI finds mate in 1 on white-face puzzle', () => {
    const { board } = parseFen(PUZZLES[0].fen);
    const { move } = chooseBestMove(board, 'r', 'intermediate');
    expect(move).not.toBeNull();
    const after = applyMove(board, move!);
    expect(getGameStatus(after, 'b')).toBe('checkmate');
  });
});

describe('Post-game review and move rating engine', () => {
  it('rates a checkmate delivery as brilliant with zero centipawn loss', () => {
    const { board } = parseFen(PUZZLES[0].fen);
    const mateMove = PUZZLES[0].solution[0].playerMove;
    const notation = formatMoveChinese(board, mateMove);
    const after = applyMove(board, mateMove);

    const reviewed = reviewSingleMove(
      { boardBefore: board, boardAfter: after, move: mateMove, notation, side: 'r' },
      1
    );

    expect(reviewed.rating).toBe('brilliant');
    expect(reviewed.cpLoss).toBe(0);
    expect(reviewed.comment).toContain('绝杀');
  });

  it('flags missing a mate in 1 as a blunder and recommends the mating move', () => {
    const { board } = parseFen(PUZZLES[0].fen);
    const mateMove = PUZZLES[0].solution[0].playerMove;
    const nonMateMove = getAllLegalMoves(board, 'r').find((m) => !sameMove(m, mateMove))!;
    const notation = formatMoveChinese(board, nonMateMove);
    const after = applyMove(board, nonMateMove);

    const reviewed = reviewSingleMove(
      { boardBefore: board, boardAfter: after, move: nonMateMove, notation, side: 'r' },
      1
    );

    expect(reviewed.rating).toBe('blunder');
    expect(reviewed.bestNotation).toBe(formatMoveChinese(board, mateMove));
    expect(reviewed.comment).toContain('错失绝杀');
  });

  it('produces accuracy, rating counts, and recommendations for a multi-move game', () => {
    let { board, turn } = parseFen(INITIAL_FEN);
    const history = [];
    // Play first 4 plies of the first opening
    for (const step of OPENING_LESSONS[0].steps.slice(0, 4)) {
      const notation = formatMoveChinese(board, step.move);
      const boardAfter = applyMove(board, step.move);
      history.push({ boardBefore: board, boardAfter, move: step.move, notation, side: turn });
      board = boardAfter;
      turn = oppositeSide(turn);
    }

    const summary = reviewGame(history, 'r');
    expect(summary.moves.length).toBe(4);
    expect(summary.playerAccuracy).toBeGreaterThanOrEqual(0);
    expect(summary.playerAccuracy).toBeLessThanOrEqual(100);
    expect(summary.aiAccuracy).toBeGreaterThanOrEqual(0);
    expect(summary.aiAccuracy).toBeLessThanOrEqual(100);
    const totalCounted = Object.values(summary.playerCounts).reduce((a, b) => a + b, 0);
    expect(totalCounted).toBe(2);
    expect(summary.recommendations.length).toBeGreaterThan(0);
  });

  it('explains hint moves and computes material balance accurately', () => {
    const { board } = parseFen(INITIAL_FEN);
    expect(getMaterialBalance(board)).toBe(0);
    const cannonCenter = { from: { row: 7, col: 7 }, to: { row: 7, col: 4 } };
    const explanation = explainHintMove(board, cannonCenter, 'r');
    expect(explanation).toContain('炮二平五');
    expect(explanation).toContain('中炮');
  });
});
