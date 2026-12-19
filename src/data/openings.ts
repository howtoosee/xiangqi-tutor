import { Move } from '../engine/types';

export interface OpeningStep {
  move: Move;
  comment: string;
}

export interface OpeningLesson {
  id: string;
  name: string;
  style: string;
  summary: string;
  steps: OpeningStep[];
}

export const OPENING_LESSONS: OpeningLesson[] = [
  {
    id: 'central-cannon-screen-horse',
    name: '中炮对屏风马',
    style: '最常见的主流对攻布局',
    summary: '红方中炮直指中路，黑方双马护中卒形成稳固防线，双方围绕中路与直车通道展开争夺。',
    steps: [
      {
        move: { from: { row: 7, col: 7 }, to: { row: 7, col: 4 } },
        comment: '红方架起中炮，直接瞄准黑方中卒，抢占进攻先手。',
      },
      {
        move: { from: { row: 0, col: 7 }, to: { row: 2, col: 6 } },
        comment: '黑方先跳正马保护中卒，避免中路空虚。',
      },
      {
        move: { from: { row: 9, col: 7 }, to: { row: 7, col: 6 } },
        comment: '红方跳正马，既保护中兵，又为右车出动让路。',
      },
      {
        move: { from: { row: 3, col: 6 }, to: { row: 4, col: 6 } },
        comment: '黑方挺起 7 路卒，疏通马路并限制红方三路马发展。',
      },
      {
        move: { from: { row: 9, col: 8 }, to: { row: 9, col: 7 } },
        comment: '红方出直车，迅速抢占肋道或河口要位。',
      },
      {
        move: { from: { row: 0, col: 8 }, to: { row: 0, col: 7 } },
        comment: '黑方同样出直车，与红车形成对峙。',
      },
      {
        move: { from: { row: 9, col: 1 }, to: { row: 7, col: 2 } },
        comment: '红方跃出左马，完成双正马布局。',
      },
      {
        move: { from: { row: 0, col: 1 }, to: { row: 2, col: 2 } },
        comment: '黑方跳起左马，正式形成稳固的屏风马阵型。',
      },
    ],
  },
  {
    id: 'same-direction-cannon',
    name: '顺手炮',
    style: '激烈对攻的经典布局',
    summary: '双方在同一侧架起中炮，出子速度快、进攻直接，适合练习子力协调与先手争夺。',
    steps: [
      {
        move: { from: { row: 7, col: 7 }, to: { row: 7, col: 4 } },
        comment: '红方炮二平五，先声夺人。',
      },
      {
        move: { from: { row: 2, col: 7 }, to: { row: 2, col: 4 } },
        comment: '黑方炮 8 平 5 针锋相对，同侧架炮对攻。',
      },
      {
        move: { from: { row: 9, col: 7 }, to: { row: 7, col: 6 } },
        comment: '红方马二进三护中兵，准备出直车。',
      },
      {
        move: { from: { row: 0, col: 7 }, to: { row: 2, col: 6 } },
        comment: '黑方马 8 进 7，同样护住中卒并畅通车路。',
      },
      {
        move: { from: { row: 9, col: 8 }, to: { row: 9, col: 7 } },
        comment: '红方车一平二出直车，准备过河压制。',
      },
      {
        move: { from: { row: 0, col: 8 }, to: { row: 1, col: 8 } },
        comment: '黑方车 9 进 1 走横车，准备平肋道反击。',
      },
    ],
  },
  {
    id: 'pawn-opening',
    name: '仙人指路对卒底炮',
    style: '灵活试探的稳健布局',
    summary: '红方先挺兵试探对方意图并疏通马路，黑方以卒底炮反击，局面变化丰富。',
    steps: [
      {
        move: { from: { row: 6, col: 2 }, to: { row: 5, col: 2 } },
        comment: '红方兵七进一，称为“仙人指路”，投石问路并活通左马。',
      },
      {
        move: { from: { row: 2, col: 1 }, to: { row: 2, col: 2 } },
        comment: '黑方炮 2 平 3 走卒底炮，直接瞄准红方七路兵与左翼。',
      },
      {
        move: { from: { row: 7, col: 7 }, to: { row: 7, col: 4 } },
        comment: '红方顺势架中炮，转入中路进攻。',
      },
      {
        move: { from: { row: 0, col: 2 }, to: { row: 2, col: 4 } },
        comment: '黑方象 3 进 5 飞象加固中路防线。',
      },
      {
        move: { from: { row: 9, col: 7 }, to: { row: 7, col: 6 } },
        comment: '红方马二进三，稳步展开右翼主力。',
      },
      {
        move: { from: { row: 0, col: 1 }, to: { row: 2, col: 0 } },
        comment: '黑方马 2 进 1 跳边马，为左翼出车创造空间。',
      },
    ],
  },
  {
    id: 'elephant-opening',
    name: '飞相局',
    style: '先稳后攻的防守反击布局',
    summary: '红方首步飞相巩固中路，不急于表露进攻方向，等待对手落子后再选择反击路线。',
    steps: [
      {
        move: { from: { row: 9, col: 6 }, to: { row: 7, col: 4 } },
        comment: '红方相三进五，先加固中路阵地。',
      },
      {
        move: { from: { row: 2, col: 1 }, to: { row: 2, col: 4 } },
        comment: '黑方炮 2 平 5 抢架中炮，力争主动。',
      },
      {
        move: { from: { row: 9, col: 7 }, to: { row: 7, col: 6 } },
        comment: '红方马二进三，稳健出子并守护中路。',
      },
      {
        move: { from: { row: 0, col: 1 }, to: { row: 2, col: 2 } },
        comment: '黑方马 2 进 3，准备出直车配合中炮。',
      },
      {
        move: { from: { row: 9, col: 8 }, to: { row: 9, col: 7 } },
        comment: '红方车一平二，迅速亮出主力直车。',
      },
      {
        move: { from: { row: 0, col: 0 }, to: { row: 0, col: 1 } },
        comment: '黑方车 1 平 2，双方均衡出车进入中局争夺。',
      },
    ],
  },
];
