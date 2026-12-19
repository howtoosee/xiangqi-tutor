import {
  Board,
  COLS,
  GameStatus,
  INITIAL_FEN,
  Move,
  PIECE_LABELS,
  Piece,
  PieceType,
  Pos,
  ROWS,
  Side,
} from './types';

export function oppositeSide(side: Side): Side {
  return side === 'r' ? 'b' : 'r';
}

export function inBounds(row: number, col: number): boolean {
  return row >= 0 && row < ROWS && col >= 0 && col < COLS;
}

export function inPalace(row: number, col: number, side: Side): boolean {
  if (col < 3 || col > 5) return false;
  return side === 'r' ? row >= 7 && row <= 9 : row >= 0 && row <= 2;
}

export function cloneBoard(board: Board): Board {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

export function createEmptyBoard(): Board {
  return Array.from({ length: ROWS }, () => Array<Piece | null>(COLS).fill(null));
}

const FEN_TO_TYPE: Record<string, PieceType> = {
  k: 'K',
  a: 'A',
  b: 'E',
  e: 'E',
  n: 'H',
  h: 'H',
  r: 'R',
  c: 'C',
  p: 'P',
};

const TYPE_TO_FEN: Record<PieceType, string> = {
  K: 'k',
  A: 'a',
  E: 'b',
  H: 'n',
  R: 'r',
  C: 'c',
  P: 'p',
};

export function parseFen(fen: string): { board: Board; turn: Side } {
  const parts = fen.trim().split(/\s+/);
  const placement = parts[0];
  const turnToken = (parts[1] || 'r').toLowerCase();
  const turn: Side = turnToken === 'b' ? 'b' : 'r';

  const rows = placement.split('/');
  if (rows.length !== ROWS) {
    throw new Error(`Invalid FEN row count: ${rows.length}`);
  }

  const board = createEmptyBoard();
  for (let r = 0; r < ROWS; r++) {
    let c = 0;
    for (const ch of rows[r]) {
      if (ch >= '1' && ch <= '9') {
        c += parseInt(ch, 10);
      } else {
        const lower = ch.toLowerCase();
        const type = FEN_TO_TYPE[lower];
        if (!type) {
          throw new Error(`Invalid FEN piece char: ${ch}`);
        }
        const side: Side = ch === ch.toUpperCase() ? 'r' : 'b';
        if (c >= COLS) {
          throw new Error(`FEN row ${r} exceeds ${COLS} columns`);
        }
        board[r][c] = { side, type };
        c += 1;
      }
    }
    if (c !== COLS) {
      throw new Error(`FEN row ${r} has ${c} columns instead of ${COLS}`);
    }
  }

  return { board, turn };
}

export function toFen(board: Board, turn: Side): string {
  const rowStrings: string[] = [];
  for (let r = 0; r < ROWS; r++) {
    let empty = 0;
    let str = '';
    for (let c = 0; c < COLS; c++) {
      const piece = board[r][c];
      if (!piece) {
        empty += 1;
      } else {
        if (empty > 0) {
          str += String(empty);
          empty = 0;
        }
        const base = TYPE_TO_FEN[piece.type];
        str += piece.side === 'r' ? base.toUpperCase() : base;
      }
    }
    if (empty > 0) {
      str += String(empty);
    }
    rowStrings.push(str);
  }
  return `${rowStrings.join('/')} ${turn}`;
}

export function createInitialBoard(): Board {
  return parseFen(INITIAL_FEN).board;
}

export function applyMove(board: Board, move: Move): Board {
  const next = cloneBoard(board);
  const piece = next[move.from.row][move.from.col];
  next[move.to.row][move.to.col] = piece;
  next[move.from.row][move.from.col] = null;
  return next;
}

export function findKing(board: Board, side: Side): Pos | null {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const p = board[r][c];
      if (p && p.side === side && p.type === 'K') {
        return { row: r, col: c };
      }
    }
  }
  return null;
}

export function isKingFacing(board: Board): boolean {
  const redKing = findKing(board, 'r');
  const blackKing = findKing(board, 'b');
  if (!redKing || !blackKing) return false;
  if (redKing.col !== blackKing.col) return false;

  const minRow = Math.min(redKing.row, blackKing.row);
  const maxRow = Math.max(redKing.row, blackKing.row);
  for (let r = minRow + 1; r < maxRow; r++) {
    if (board[r][redKing.col]) return false;
  }
  return true;
}

export function getPseudoLegalMovesForPiece(board: Board, pos: Pos): Move[] {
  const piece = board[pos.row][pos.col];
  if (!piece) return [];

  const moves: Move[] = [];
  const { row, col } = pos;
  const { side, type } = piece;

  const pushIfValid = (toRow: number, toCol: number) => {
    if (!inBounds(toRow, toCol)) return;
    const target = board[toRow][toCol];
    if (target && target.side === side) return;
    moves.push({
      from: { row, col },
      to: { row: toRow, col: toCol },
      captured: target,
    });
  };

  switch (type) {
    case 'K': {
      const dirs = [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ];
      for (const [dr, dc] of dirs) {
        const nr = row + dr;
        const nc = col + dc;
        if (inPalace(nr, nc, side)) {
          pushIfValid(nr, nc);
        }
      }
      break;
    }

    case 'A': {
      const dirs = [
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1],
      ];
      for (const [dr, dc] of dirs) {
        const nr = row + dr;
        const nc = col + dc;
        if (inPalace(nr, nc, side)) {
          pushIfValid(nr, nc);
        }
      }
      break;
    }

    case 'E': {
      const dirs = [
        [-2, -2, -1, -1],
        [-2, 2, -1, 1],
        [2, -2, 1, -1],
        [2, 2, 1, 1],
      ];
      for (const [dr, dc, er, ec] of dirs) {
        const nr = row + dr;
        const nc = col + dc;
        if (!inBounds(nr, nc)) continue;
        // Elephant cannot cross the river
        if (side === 'r' && nr < 5) continue;
        if (side === 'b' && nr > 4) continue;
        // Elephant eye must be empty
        if (board[row + er][col + ec]) continue;
        pushIfValid(nr, nc);
      }
      break;
    }

    case 'H': {
      const steps = [
        [-2, -1, -1, 0],
        [-2, 1, -1, 0],
        [2, -1, 1, 0],
        [2, 1, 1, 0],
        [-1, -2, 0, -1],
        [1, -2, 0, -1],
        [-1, 2, 0, 1],
        [1, 2, 0, 1],
      ];
      for (const [dr, dc, lr, lc] of steps) {
        const nr = row + dr;
        const nc = col + dc;
        if (!inBounds(nr, nc)) continue;
        // Horse leg must be empty
        if (board[row + lr][col + lc]) continue;
        pushIfValid(nr, nc);
      }
      break;
    }

    case 'R': {
      const dirs = [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ];
      for (const [dr, dc] of dirs) {
        let nr = row + dr;
        let nc = col + dc;
        while (inBounds(nr, nc)) {
          const target = board[nr][nc];
          if (!target) {
            moves.push({ from: { row, col }, to: { row: nr, col: nc }, captured: null });
          } else {
            if (target.side !== side) {
              moves.push({ from: { row, col }, to: { row: nr, col: nc }, captured: target });
            }
            break;
          }
          nr += dr;
          nc += dc;
        }
      }
      break;
    }

    case 'C': {
      const dirs = [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ];
      for (const [dr, dc] of dirs) {
        let nr = row + dr;
        let nc = col + dc;
        let jumped = false;
        while (inBounds(nr, nc)) {
          const target = board[nr][nc];
          if (!jumped) {
            if (!target) {
              moves.push({ from: { row, col }, to: { row: nr, col: nc }, captured: null });
            } else {
              jumped = true;
            }
          } else {
            if (target) {
              if (target.side !== side) {
                moves.push({ from: { row, col }, to: { row: nr, col: nc }, captured: target });
              }
              break;
            }
          }
          nr += dr;
          nc += dc;
        }
      }
      break;
    }

    case 'P': {
      const forward = side === 'r' ? -1 : 1;
      pushIfValid(row + forward, col);
      const crossedRiver = side === 'r' ? row <= 4 : row >= 5;
      if (crossedRiver) {
        pushIfValid(row, col - 1);
        pushIfValid(row, col + 1);
      }
      break;
    }
  }

  return moves;
}

export function isSquareAttacked(board: Board, target: Pos, bySide: Side): boolean {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const p = board[r][c];
      if (!p || p.side !== bySide) continue;
      const moves = getPseudoLegalMovesForPiece(board, { row: r, col: c });
      if (moves.some((m) => m.to.row === target.row && m.to.col === target.col)) {
        return true;
      }
    }
  }
  return false;
}

export function isInCheck(board: Board, side: Side): boolean {
  const kingPos = findKing(board, side);
  if (!kingPos) return false;
  if (isKingFacing(board)) return true;
  return isSquareAttacked(board, kingPos, oppositeSide(side));
}

export function getLegalMovesForPiece(board: Board, pos: Pos): Move[] {
  const piece = board[pos.row][pos.col];
  if (!piece) return [];
  const pseudo = getPseudoLegalMovesForPiece(board, pos);
  return pseudo.filter((move) => {
    const next = applyMove(board, move);
    return !isInCheck(next, piece.side);
  });
}

export function getAllLegalMoves(board: Board, side: Side): Move[] {
  const all: Move[] = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const p = board[r][c];
      if (p && p.side === side) {
        all.push(...getLegalMovesForPiece(board, { row: r, col: c }));
      }
    }
  }
  return all;
}

export function getGameStatus(board: Board, turn: Side): GameStatus {
  const legalMoves = getAllLegalMoves(board, turn);
  const inCheck = isInCheck(board, turn);
  if (legalMoves.length === 0) {
    return inCheck ? 'checkmate' : 'stalemate';
  }
  return inCheck ? 'check' : 'playing';
}

const RED_DIGITS = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
const BLACK_DIGITS = ['', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

function colToFileNum(col: number, side: Side): number {
  return side === 'r' ? 9 - col : col + 1;
}

function numToDigit(n: number, side: Side): string {
  return side === 'r' ? RED_DIGITS[n] : BLACK_DIGITS[n];
}

export function formatMoveChinese(board: Board, move: Move): string {
  const piece = board[move.from.row][move.from.col];
  if (!piece) return '';

  const { side, type } = piece;
  const label = PIECE_LABELS[side][type];

  // Check if another same-side, same-type piece is on the same file
  const sameColRows: number[] = [];
  for (let r = 0; r < ROWS; r++) {
    const p = board[r][move.from.col];
    if (p && p.side === side && p.type === type) {
      sameColRows.push(r);
    }
  }

  let prefix = '';
  if (sameColRows.length === 1 || type === 'A' || type === 'E' || type === 'K') {
    const fromFile = colToFileNum(move.from.col, side);
    prefix = `${label}${numToDigit(fromFile, side)}`;
  } else {
    // Sort from front to back relative to side
    const sorted = [...sameColRows].sort((a, b) => (side === 'r' ? a - b : b - a));
    const idx = sorted.indexOf(move.from.row);
    if (sorted.length === 2) {
      prefix = `${idx === 0 ? '前' : '后'}${label}`;
    } else {
      const posNames = ['前', '二', '三', '四', '五'];
      prefix = `${posNames[idx] ?? idx + 1}${label}`;
    }
  }

  const rowDiff = move.to.row - move.from.row;
  const isRed = side === 'r';
  let action: '进' | '退' | '平';
  if (rowDiff === 0) {
    action = '平';
  } else if ((isRed && rowDiff < 0) || (!isRed && rowDiff > 0)) {
    action = '进';
  } else {
    action = '退';
  }

  const isLinearPiece = type === 'K' || type === 'R' || type === 'C' || type === 'P';
  let targetStr = '';
  if (action === '平' || !isLinearPiece) {
    const toFile = colToFileNum(move.to.col, side);
    targetStr = numToDigit(toFile, side);
  } else {
    const steps = Math.abs(rowDiff);
    targetStr = numToDigit(steps, side);
  }

  return `${prefix}${action}${targetStr}`;
}

export function samePos(a: Pos | null | undefined, b: Pos | null | undefined): boolean {
  if (!a || !b) return false;
  return a.row === b.row && a.col === b.col;
}

export function sameMove(a: Move, b: Move): boolean {
  return samePos(a.from, b.from) && samePos(a.to, b.to);
}
