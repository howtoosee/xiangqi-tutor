import { Move } from '../engine/types';

export interface PuzzleStep {
  playerMove: Move;
  replyMove?: Move;
  comment: string;
}

export interface Puzzle {
  id: string;
  title: string;
  pattern: string;
  level: '入门' | '进阶' | '实战';
  goal: string;
  description: string;
  hint: string;
  fen: string;
  solution: PuzzleStep[];
}

export const PUZZLES: Puzzle[] = [
  {
    id: 'white-face',
    title: '白脸将',
    pattern: '借帅助攻',
    level: '入门',
    goal: '红先，一步杀',
    description: '利用将帅不能照面的规则，红帅封锁中路，红车直接照将绝杀。',
    hint: '将红车平移到黑将所在的竖线。',
    fen: '3k5/9/9/9/9/1R7/9/9/9/4K4 r',
    solution: [
      {
        playerMove: { from: { row: 5, col: 1 }, to: { row: 5, col: 3 } },
        comment: '车八平六将死。黑将无法退让，也不能平移到中路与红帅照面。',
      },
    ],
  },
  {
    id: 'double-cannon',
    title: '重炮杀',
    pattern: '双炮协同',
    level: '入门',
    goal: '红先，一步杀',
    description: '双炮在同一直线上形成重炮阵型，对方既无法躲避也无法垫子解杀。',
    hint: '把后方的红炮平移到中路，与前炮排成一条直线。',
    fen: '3aka3/9/9/4C4/9/2C6/9/9/9/5K3 r',
    solution: [
      {
        playerMove: { from: { row: 5, col: 2 }, to: { row: 5, col: 4 } },
        comment: '炮七平五形成重炮绝杀。黑士即使垫在中路，也会成为前炮的新炮架。',
      },
    ],
  },
  {
    id: 'horse-cannon',
    title: '马后炮',
    pattern: '马炮配合',
    level: '入门',
    goal: '红先，一步杀',
    description: '红马控制黑将左右两侧退路，红炮在马后借马为架照将绝杀。',
    hint: '把红炮平移到红马正后方，借马做炮架。',
    fen: '4k4/9/4N4/9/9/9/2C6/9/9/5K3 r',
    solution: [
      {
        playerMove: { from: { row: 6, col: 2 }, to: { row: 6, col: 4 } },
        comment: '炮七平五将死。红马封住黑将左右两路，红炮封住中路。',
      },
    ],
  },
  {
    id: 'crouching-horse',
    title: '卧槽马',
    pattern: '车马配合',
    level: '进阶',
    goal: '红先，一步杀',
    description: '红马跳到对方底线前一步的“卧槽”位置，配合红车封锁形成杀棋。',
    hint: '红马向右上方跳至底线前一步的卧槽点。',
    fen: '4ka3/4a4/9/1N7/3R5/9/9/9/9/5K3 r',
    solution: [
      {
        playerMove: { from: { row: 3, col: 1 }, to: { row: 1, col: 2 } },
        comment: '马八进七卧槽照将。黑将左路被红车封锁，右侧与下方被己方双士堵住。',
      },
    ],
  },
  {
    id: 'corner-horse',
    title: '挂角马',
    pattern: '车马配合',
    level: '进阶',
    goal: '红先，一步杀',
    description: '红马跃上九宫士角位置照将，配合横线红车封死黑将退路。',
    hint: '红马跳到黑方九宫左下角（士角位置）。',
    fen: '3aka3/7R1/9/9/2N6/9/9/9/9/5K3 r',
    solution: [
      {
        playerMove: { from: { row: 4, col: 2 }, to: { row: 2, col: 3 } },
        comment: '马七进六挂角照将。黑将下路被红车封死，左右被双士阻挡。',
      },
    ],
  },
  {
    id: 'fishing-horse',
    title: '钓鱼马',
    pattern: '车马配合',
    level: '进阶',
    goal: '红先，一步杀',
    description: '红马预先占据钓鱼位封锁黑将出路，红车沉底一击绝杀。',
    hint: '红车直接进到底线照将。',
    fen: '4ka3/9/2N6/9/R8/9/9/9/9/5K3 r',
    solution: [
      {
        playerMove: { from: { row: 4, col: 0 }, to: { row: 0, col: 0 } },
        comment: '车九进四沉底将死。钓鱼马同时封住黑将向前与向左的退路。',
      },
    ],
  },
  {
    id: 'iron-bolt',
    title: '铁门栓',
    pattern: '车兵借帅',
    level: '实战',
    goal: '红先，一步杀',
    description: '红帅牵制中路黑士，红车在红兵掩护下切入肋道形成铁门栓绝杀。',
    hint: '红车直进底线，利用红兵保护并牵制中路黑士。',
    fen: '2P1ka3/4a4/9/9/3R5/9/9/9/9/4K4 r',
    solution: [
      {
        playerMove: { from: { row: 4, col: 3 }, to: { row: 0, col: 3 } },
        comment: '车六进四绝杀。中路黑士因红帅牵制无法吃车，黑将也无法吃掉有兵保护的红车。',
      },
    ],
  },
  {
    id: 'alternating-rooks',
    title: '双车错',
    pattern: '双车连杀',
    level: '实战',
    goal: '红先，两步杀',
    description: '双车交替照将，一步步压缩黑将活动空间，最终逼至底线绝杀。',
    hint: '先用下方红车照将把黑将逼回底线，再用另一辆红车沉底绝杀。',
    fen: '9/4k4/1R7/9/9/2R6/9/9/9/5K3 r',
    solution: [
      {
        playerMove: { from: { row: 5, col: 2 }, to: { row: 1, col: 2 } },
        replyMove: { from: { row: 1, col: 4 }, to: { row: 0, col: 4 } },
        comment: '车七进四照将，逼迫黑将退回底线。',
      },
      {
        playerMove: { from: { row: 2, col: 1 }, to: { row: 0, col: 1 } },
        comment: '车八进二沉底绝杀，完成经典双车错。',
      },
    ],
  },
];
