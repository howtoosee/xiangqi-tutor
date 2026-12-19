import React from 'react';
import { Award, ChevronRight, Sparkles, TrendingUp } from 'lucide-react';
import {
  GameReviewSummary,
  MoveRating,
  RATING_META,
  ReviewedMove,
} from '../engine/review';

const RATING_ORDER: MoveRating[] = [
  'brilliant',
  'best',
  'good',
  'inaccuracy',
  'mistake',
  'blunder',
];

export function formatEvalLabel(evalRed: number): string {
  if (Math.abs(evalRed) >= 1400) {
    return evalRed > 0 ? '红胜势' : '黑胜势';
  }
  if (Math.abs(evalRed) < 40) {
    return '均势';
  }
  const pawns = (Math.abs(evalRed) / 100).toFixed(1);
  return evalRed > 0 ? `红优 +${pawns}` : `黑优 +${pawns}`;
}

export const EvalBar: React.FC<{ evalRed: number }> = ({ evalRed }) => {
  // Smooth sigmoid-like mapping from [-1200, +1200] to [6%, 94%] Red share
  const clamped = Math.max(-1200, Math.min(1200, evalRed));
  const redPct = Math.round(50 + (clamped / 1200) * 44);
  const label = formatEvalLabel(evalRed);

  return (
    <div className="eval-bar-wrap" aria-label={`局势评估：${label}`}>
      <div className="eval-bar-track">
        <div className="eval-bar-red" style={{ width: `${redPct}%` }} />
      </div>
      <span className="eval-bar-label">{label}</span>
    </div>
  );
};

interface EvalChartProps {
  moves: ReviewedMove[];
  currentPly: number;
  onSelectPly: (ply: number) => void;
}

const EvalChart: React.FC<EvalChartProps> = ({ moves, currentPly, onSelectPly }) => {
  if (moves.length === 0) return null;

  const W = 320;
  const H = 82;
  const PAD_X = 8;
  const PAD_Y = 8;
  const innerW = W - PAD_X * 2;
  const innerH = H - PAD_Y * 2;
  const midY = PAD_Y + innerH / 2;

  const points = [0, ...moves.map((m) => m.evalAfterRed)];
  const stepX = points.length > 1 ? innerW / (points.length - 1) : innerW;

  const toCoord = (idx: number, val: number) => {
    const clamped = Math.max(-1000, Math.min(1000, val));
    const x = PAD_X + idx * stepX;
    const y = midY - (clamped / 1000) * (innerH / 2);
    return { x, y };
  };

  const coords = points.map((v, i) => toCoord(i, v));
  const linePath = coords
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${midY.toFixed(
    1
  )} L ${coords[0].x.toFixed(1)} ${midY.toFixed(1)} Z`;

  const activeCoord = coords[Math.min(currentPly, coords.length - 1)];

  return (
    <div className="eval-chart-box">
      <div className="eval-chart-header">
        <span className="eval-chart-title">
          <TrendingUp size={14} /> 局势走势（点击跳转）
        </span>
        <span className="eval-chart-legend">上红优 · 下黑优</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="eval-chart-svg">
        <rect x={0} y={0} width={W} height={midY} fill="rgba(185, 28, 28, 0.05)" />
        <rect x={0} y={midY} width={W} height={H - midY} fill="rgba(30, 41, 59, 0.06)" />
        <line
          x1={PAD_X}
          y1={midY}
          x2={W - PAD_X}
          y2={midY}
          stroke="#cbb89d"
          strokeDasharray="3 3"
          strokeWidth={1}
        />
        <path d={areaPath} fill="rgba(185, 28, 28, 0.14)" />
        <path d={linePath} fill="none" stroke="#9a3412" strokeWidth={2} strokeLinejoin="round" />

        {/* Highlight blunders/mistakes as dots */}
        {moves.map((m, idx) => {
          if (m.rating !== 'blunder' && m.rating !== 'mistake' && m.rating !== 'brilliant') {
            return null;
          }
          const pt = coords[idx + 1];
          return (
            <circle
              key={m.ply}
              cx={pt.x}
              cy={pt.y}
              r={3.2}
              fill={RATING_META[m.rating].color}
              stroke="#fff"
              strokeWidth={1}
              style={{ cursor: 'pointer' }}
              onClick={() => onSelectPly(m.ply)}
            />
          );
        })}

        {/* Active ply indicator */}
        {activeCoord && (
          <>
            <line
              x1={activeCoord.x}
              y1={PAD_Y}
              x2={activeCoord.x}
              y2={H - PAD_Y}
              stroke="#b91c1c"
              strokeWidth={1.3}
              strokeDasharray="2 2"
            />
            <circle
              cx={activeCoord.x}
              cy={activeCoord.y}
              r={4.5}
              fill="#b91c1c"
              stroke="#fff"
              strokeWidth={1.6}
            />
          </>
        )}

        {/* Invisible clickable hit zones per ply */}
        {coords.map((pt, idx) => (
          <rect
            key={`hit-${idx}`}
            x={pt.x - stepX / 2}
            y={0}
            width={Math.max(stepX, 6)}
            height={H}
            fill="transparent"
            style={{ cursor: 'pointer' }}
            onClick={() => onSelectPly(idx)}
          />
        ))}
      </svg>
    </div>
  );
};

interface GameReviewPanelProps {
  review: GameReviewSummary;
  currentPly: number;
  onSelectPly: (ply: number) => void;
  onNavigateTab: (tab: 'openings' | 'middlegame' | 'puzzles') => void;
}

export const GameReviewPanel: React.FC<GameReviewPanelProps> = ({
  review,
  currentPly,
  onSelectPly,
  onNavigateTab,
}) => {
  const activeMove = currentPly > 0 ? review.moves[currentPly - 1] : null;

  return (
    <>
      <div className="card">
        <h2 className="card-title">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Award size={18} color="var(--red)" />
            对局复盘报告
          </span>
          <span className="badge">共 {review.moves.length} 步</span>
        </h2>

        <div className="accuracy-grid">
          <div className="accuracy-box highlight">
            <span className="accuracy-label">
              你的精准度（{review.playerSide === 'r' ? '执红' : '执黑'}）
            </span>
            <strong className="accuracy-value">{review.playerAccuracy}%</strong>
          </div>
          <div className="accuracy-box">
            <span className="accuracy-label">电脑精准度</span>
            <strong className="accuracy-value">{review.aiAccuracy}%</strong>
          </div>
        </div>

        <div className="rating-counts-grid">
          {RATING_ORDER.map((r) => {
            const meta = RATING_META[r];
            const count = review.playerCounts[r];
            return (
              <div
                key={r}
                className="rating-count-pill"
                style={{
                  borderColor: count > 0 ? meta.color : 'var(--border)',
                  background: count > 0 ? meta.bg : 'var(--surface-alt)',
                }}
              >
                <span className="rating-sym" style={{ color: meta.color }}>
                  {meta.symbol}
                </span>
                <span className="rating-name">{meta.label}</span>
                <strong style={{ color: count > 0 ? meta.color : 'var(--text-muted)' }}>
                  {count}
                </strong>
              </div>
            );
          })}
        </div>

        <EvalChart
          moves={review.moves}
          currentPly={currentPly}
          onSelectPly={onSelectPly}
        />

        {activeMove && (
          <div
            className="review-active-note"
            style={{
              borderLeftColor: RATING_META[activeMove.rating].color,
              background: RATING_META[activeMove.rating].bg,
            }}
          >
            <div className="review-active-head">
              <strong>
                第 {activeMove.ply} 步 · {activeMove.side === 'r' ? '红' : '黑'}「
                {activeMove.notation}」
              </strong>
              <span
                className="rating-tag"
                style={{
                  background: RATING_META[activeMove.rating].color,
                  color: '#fff',
                }}
              >
                {RATING_META[activeMove.rating].symbol} {RATING_META[activeMove.rating].label}
              </span>
            </div>
            <p className="review-active-text">{activeMove.comment}</p>
          </div>
        )}
      </div>

      {review.keyMoments.length > 0 && (
        <div className="card">
          <h2 className="card-title">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Sparkles size={16} color="var(--amber)" />
              关键失误回顾
            </span>
          </h2>
          <div className="key-moments-list">
            {review.keyMoments.map((m) => {
              const meta = RATING_META[m.rating];
              return (
                <button
                  key={m.ply}
                  className={`key-moment-item ${currentPly === m.ply ? 'active' : ''}`}
                  onClick={() => onSelectPly(m.ply)}
                >
                  <div className="key-moment-top">
                    <span>
                      第 {m.ply} 步：<strong>{m.notation}</strong>
                    </span>
                    <span
                      className="rating-tag"
                      style={{ background: meta.color, color: '#fff' }}
                    >
                      {meta.symbol} {meta.label}
                    </span>
                  </div>
                  <div className="key-moment-sub">
                    {m.bestNotation ? `建议改走：${m.bestNotation}` : m.comment}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="card">
        <h2 className="card-title">评分棋谱</h2>
        <div className="review-move-grid">
          {review.moves.map((m) => {
            const meta = RATING_META[m.rating];
            const isPlayer = m.side === review.playerSide;
            return (
              <button
                key={m.ply}
                className={`review-move-chip ${currentPly === m.ply ? 'active' : ''} ${
                  isPlayer ? 'is-player' : ''
                }`}
                onClick={() => onSelectPly(m.ply)}
              >
                <span className="review-move-num">
                  {m.ply}. {m.side === 'r' ? '红' : '黑'}
                </span>
                <span className="review-move-not">{m.notation}</span>
                <span
                  className="review-move-badge"
                  style={{
                    background: currentPly === m.ply ? 'rgba(255,255,255,0.22)' : meta.bg,
                    color: currentPly === m.ply ? '#fff' : meta.color,
                  }}
                >
                  {meta.symbol}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="card">
        <h2 className="card-title">针对性练习建议</h2>
        <div className="study-rec-list">
          {review.recommendations.map((rec, i) => (
            <button
              key={i}
              className="study-rec-item"
              onClick={() => onNavigateTab(rec.tab)}
            >
              <div>
                <strong>{rec.title}</strong>
                <div className="study-rec-reason">{rec.reason}</div>
              </div>
              <ChevronRight size={16} />
            </button>
          ))}
        </div>
      </div>
    </>
  );
};
