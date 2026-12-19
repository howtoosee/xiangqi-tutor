export type Side = 'r' | 'b';

export type PieceType = 'K' | 'A' | 'E' | 'H' | 'R' | 'C' | 'P';

export interface Piece {
  side: Side;
  type: PieceType;
}

export type Board = (Piece | null)[][];

export interface Pos {
  row: number;
  col: number;
}

export interface Move {
  from: Pos;
  to: Pos;
  captured?: Piece | null;
}

export type GameStatus = 'playing' | 'check' | 'checkmate' | 'stalemate';

export type Difficulty = 'beginner' | 'intermediate' | 'advanced';

export const ROWS = 10;
export const COLS = 9;

export const INITIAL_FEN =
  'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR r';

export const PIECE_LABELS: Record<Side, Record<PieceType, string>> = {
  r: {
    K: '帅',
    A: '仕',
    E: '相',
    H: '马',
    R: '车',
    C: '炮',
    P: '兵',
  },
  b: {
    K: '将',
    A: '士',
    E: '象',
    H: '马',
    R: '车',
    C: '炮',
    P: '卒',
  },
};
