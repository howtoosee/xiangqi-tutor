import { Move } from '../engine/types';

export interface TacticStep {
  playerMove: Move;
  replyMove?: Move;
  comment: string;
}

export interface MiddleGameTactic {
  id: string;
  title: string;
  category: '捉双' | '闪击抽将' | '牵制' | '串打' | '引离' | '借将破防';
  level: '入门' | '进阶' | '实战';
  goal: string;
  summary: string;
  hint: string;
  fen: string;
  solution: TacticStep[];
  minMaterialGain: number;
}

export const MIDDLEGAME_TACTICS: MiddleGameTactic[] = [
  {
    id: 'royal-fork',
    title: '马踏王车',
    category: '捉双',
    level: '入门',
    goal: '红先，两步得车',
    summary: '利用马的“日”字步同时将军并攻击黑方无根大车，迫使黑将躲避后顺手吃车。',
    hint: '红马跳向黑方左翼，同时照将并瞄准底角黑车。',
    fen: 'r2aka3/9/9/3N5/9/9/9/9/9/5K3 r',
    minMaterialGain: 900,
    solution: [
      {
        playerMove: { from: { row: 3, col: 3 }, to: { row: 1, col: 2 } },
        replyMove: { from: { row: 0, col: 4 }, to: { row: 1, col: 4 } },
        comment: '马六进七同时照将并捉黑车。黑将只能进一躲避。',
      },
      {
        playerMove: { from: { row: 1, col: 2 }, to: { row: 0, col: 0 } },
        comment: '马七进九吃掉黑车，净得一车建立胜势。',
      },
    ],
  },
  {
    id: 'discovered-check',
    title: '闪击抽车',
    category: '闪击抽将',
    level: '入门',
    goal: '红先，两步得车',
    summary: '移开挡在红车前方的红马，既露出后方红车照将，又让红马顺势捉住黑方底线大车。',
    hint: '红马向右上方跳出，露出中路红车照将，同时瞄准右侧黑车。',
    fen: '3aka1r1/9/9/4N4/9/9/4R4/9/9/5K3 r',
    minMaterialGain: 900,
    solution: [
      {
        playerMove: { from: { row: 3, col: 4 }, to: { row: 2, col: 6 } },
        replyMove: { from: { row: 0, col: 3 }, to: { row: 1, col: 4 } },
        comment: '马五进三闪露红车照将，同时捉住黑方 8 路车。黑方被迫补士应将。',
      },
      {
        playerMove: { from: { row: 2, col: 6 }, to: { row: 0, col: 7 } },
        comment: '马三进二吃掉黑车，完成典型闪击抽子。',
      },
    ],
  },
  {
    id: 'rook-pin',
    title: '中路牵制',
    category: '牵制',
    level: '入门',
    goal: '红先，两步得马',
    summary: '黑马位于黑将正前方。红车先占中路将黑马拴在黑将前面，使其无法逃脱后再吃掉。',
    hint: '红车平移到中路，利用黑将把黑马钉死在原地。',
    fen: '3aka3/9/9/p3n4/9/9/2R6/9/9/5K3 r',
    minMaterialGain: 400,
    solution: [
      {
        playerMove: { from: { row: 6, col: 2 }, to: { row: 6, col: 4 } },
        replyMove: { from: { row: 3, col: 0 }, to: { row: 4, col: 0 } },
        comment: '车七平五拴住黑马。黑马若跳开会导致黑将被吃，只能原地受制。',
      },
      {
        playerMove: { from: { row: 6, col: 4 }, to: { row: 3, col: 4 } },
        comment: '车五进三吃掉被牵制的黑马，净赚一子。',
      },
    ],
  },
  {
    id: 'rook-skewer',
    title: '底线串打',
    category: '串打',
    level: '进阶',
    goal: '红先，两步得车',
    summary: '黑将与黑车位于同一底线。红车切入底线先照将，逼走黑将后顺势吃掉后方黑车。',
    hint: '红车直接进到底线照将，串打黑将与后方黑车。',
    fen: '4k2r1/9/9/9/1R7/9/9/9/9/5K3 r',
    minMaterialGain: 900,
    solution: [
      {
        playerMove: { from: { row: 4, col: 1 }, to: { row: 0, col: 1 } },
        replyMove: { from: { row: 0, col: 4 }, to: { row: 1, col: 4 } },
        comment: '车八进四底线照将，串打黑将与黑车。黑将只能上移躲避。',
      },
      {
        playerMove: { from: { row: 0, col: 1 }, to: { row: 0, col: 7 } },
        comment: '车八平二长驱直入吃掉黑车。',
      },
    ],
  },
  {
    id: 'deflection-check',
    title: '引离护卫',
    category: '引离',
    level: '进阶',
    goal: '红先，两步得车',
    summary: '黑车由黑将贴身保护，红车暂不能直接吃。先用红马照将把黑将赶离原位，再吃掉失根黑车。',
    hint: '用红马跳到右上方照将，逼迫黑将离开保护黑车的位置。',
    fen: '4ka3/1R2r4/9/3N5/9/9/9/9/9/5K3 r',
    minMaterialGain: 900,
    solution: [
      {
        playerMove: { from: { row: 3, col: 3 }, to: { row: 2, col: 5 } },
        replyMove: { from: { row: 0, col: 4 }, to: { row: 0, col: 3 } },
        comment: '马六进四照将，逼迫黑将平移，放弃对黑车的保护。',
      },
      {
        playerMove: { from: { row: 1, col: 1 }, to: { row: 1, col: 4 } },
        comment: '车八平五白吃失根黑车，完成引离战术。',
      },
    ],
  },
  {
    id: 'cannon-clearance',
    title: '借将破防',
    category: '借将破防',
    level: '实战',
    goal: '红先，两步得车',
    summary: '黑马挡在红车与黑车之间。红炮平中路借黑马照将，迫使黑马跳开应将，顺势打通车路吃掉黑车。',
    hint: '红炮平移到中路，借黑马作炮架照将。',
    fen: '3aka3/1R2n2r1/9/9/9/9/1C7/9/9/5K3 r',
    minMaterialGain: 900,
    solution: [
      {
        playerMove: { from: { row: 6, col: 1 }, to: { row: 6, col: 4 } },
        replyMove: { from: { row: 1, col: 4 }, to: { row: 3, col: 3 } },
        comment: '炮八平五借马照将。黑将无处可躲，黑马被迫跳离原位解将。',
      },
      {
        playerMove: { from: { row: 1, col: 1 }, to: { row: 1, col: 7 } },
        comment: '车八平二穿透空出的横线，直接吃掉黑车。',
      },
    ],
  },
];
