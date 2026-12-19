import { PieceType, Pos } from '../engine/types';

export interface PieceLesson {
  id: string;
  pieceType: PieceType;
  name: string;
  redChar: string;
  blackChar: string;
  summary: string;
  rules: string[];
  tip: string;
  fen: string;
  focusPos: Pos;
}

export const PIECE_LESSONS: PieceLesson[] = [
  {
    id: 'king',
    pieceType: 'K',
    name: '帅 / 将',
    redChar: '帅',
    blackChar: '将',
    summary: '全盘核心棋子。被将死或无子可走时判负。',
    rules: [
      '只能在己方九宫格内移动。',
      '每次沿横线或竖线走 1 步，不能斜走。',
      '红帅与黑将不能在同一竖线上直接对面（将帅照面）。',
    ],
    tip: '点击红帅，观察黑将所在竖线为何不能直接走入。',
    fen: '3k5/9/9/9/9/9/9/9/4K4/9 r',
    focusPos: { row: 8, col: 4 },
  },
  {
    id: 'advisor',
    pieceType: 'A',
    name: '仕 / 士',
    redChar: '仕',
    blackChar: '士',
    summary: '九宫内的贴身护卫，负责保护帅与将。',
    rules: [
      '只能在己方九宫格内移动。',
      '每次沿九宫斜线走 1 步。',
      '双仕联防可挡住中路直线进攻。',
    ],
    tip: '点击红仕，测试斜线步法与九宫边界。',
    fen: '3k5/9/9/9/9/9/9/9/4A4/4K4 r',
    focusPos: { row: 8, col: 4 },
  },
  {
    id: 'elephant',
    pieceType: 'E',
    name: '相 / 象',
    redChar: '相',
    blackChar: '象',
    summary: '防守型棋子，用来稳固己方阵地。',
    rules: [
      '每次走“田”字对角线（横 2 格、竖 2 格）。',
      '不能越过楚河汉界进入对方半场。',
      '“田”字中心若有任意棋子阻挡，则不能飞过（塞象眼）。',
    ],
    tip: '左上方象眼被黑卒堵住，点击红相查看被阻挡的方向。',
    fen: '3k5/9/9/9/9/9/3p5/4E4/9/4K4 r',
    focusPos: { row: 7, col: 4 },
  },
  {
    id: 'horse',
    pieceType: 'H',
    name: '马',
    redChar: '马',
    blackChar: '马',
    summary: '中近距离灵活攻击棋子，擅长双敲和配合杀法。',
    rules: [
      '每次走“日”字：先直走 1 步，再斜走 1 步。',
      '直走那 1 步的位置若有任意棋子，则该方向被阻挡（蹩马腿）。',
      '处于棋盘中央时，最多可控制 8 个点。',
    ],
    tip: '红马正上方被黑卒蹩住马腿，点击红马查看剩余合法落点。',
    fen: '3k5/9/9/9/4p4/4N4/9/9/9/4K4 r',
    focusPos: { row: 5, col: 4 },
  },
  {
    id: 'rook',
    pieceType: 'R',
    name: '车',
    redChar: '车',
    blackChar: '车',
    summary: '威力最大的主力棋子，攻守兼备。',
    rules: [
      '沿横线或竖线任意步数直线移动。',
      '路径上不能越过其他棋子。',
      '开局应尽快出动双车，占领要道。',
    ],
    tip: '点击红车，观察直线控制范围和吃子落点。',
    fen: '3k5/9/4p4/9/9/1p2R2p1/9/9/9/4K4 r',
    focusPos: { row: 5, col: 4 },
  },
  {
    id: 'cannon',
    pieceType: 'C',
    name: '炮',
    redChar: '炮',
    blackChar: '炮',
    summary: '远程打击棋子，吃子方式与行棋方式不同。',
    rules: [
      '不吃子时与车相同，沿直线走任意空位。',
      '吃子时必须隔着恰好 1 枚棋子（炮架），再打中后方的对方棋子。',
      '炮架可以是己方棋子，也可以是对方棋子。',
    ],
    tip: '红炮可通过上方红兵或右侧黑卒作为炮架吃子，点击红炮体验。',
    fen: '3k5/9/4n4/9/4P4/4C1p1r/9/9/9/4K4 r',
    focusPos: { row: 5, col: 4 },
  },
  {
    id: 'pawn',
    pieceType: 'P',
    name: '兵 / 卒',
    redChar: '兵',
    blackChar: '卒',
    summary: '数量最多的前锋棋子，过河后威力明显增强。',
    rules: [
      '未过河前，每次只能向前走 1 步。',
      '过河后，每次可向前、向左或向右走 1 步。',
      '无论是否过河，兵卒永远不能后退。',
    ],
    tip: '对比棋盘上已过河与未过河的两枚红兵，点击查看走法差异。',
    fen: '3k5/9/9/3P5/9/9/5P3/9/9/4K4 r',
    focusPos: { row: 3, col: 3 },
  },
];
