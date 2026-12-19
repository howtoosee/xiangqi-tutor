import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Crosshair,
  GraduationCap,
  Lightbulb,
  RotateCcw,
  Swords,
  Undo2,
} from 'lucide-react';
import { XiangqiBoard } from './components/XiangqiBoard';
import { PIECE_LESSONS } from './data/lessons';
import { MIDDLEGAME_TACTICS } from './data/middlegame';
import { OPENING_LESSONS } from './data/openings';
import { PUZZLES } from './data/puzzles';
import { chooseBestMove } from './engine/ai';
import { Board, Difficulty, INITIAL_FEN, Move, Pos, Side } from './engine/types';
import {
  applyMove,
  findKing,
  formatMoveChinese,
  getGameStatus,
  getLegalMovesForPiece,
  isInCheck,
  oppositeSide,
  parseFen,
  sameMove,
  samePos,
} from './engine/xiangqi';

type TabId = 'rules' | 'openings' | 'middlegame' | 'puzzles' | 'play';

interface HistoryEntry {
  boardBefore: Board;
  boardAfter: Board;
  move: Move;
  notation: string;
  side: Side;
}

const SOLVED_STORAGE_KEY = 'xiangqi-tutor-solved-puzzles-v1';
const SOLVED_TACTICS_KEY = 'xiangqi-tutor-solved-tactics-v1';

function loadSolvedIds(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabId>('rules');

  // --- Mode 1: Pieces & Rules ---
  const [lessonIdx, setLessonIdx] = useState(0);
  const currentLesson = PIECE_LESSONS[lessonIdx];
  const [lessonBoard, setLessonBoard] = useState<Board>(() => parseFen(currentLesson.fen).board);
  const [lessonSelected, setLessonSelected] = useState<Pos | null>(currentLesson.focusPos);
  const [lessonLastMove, setLessonLastMove] = useState<Move | null>(null);

  const selectLesson = (idx: number) => {
    const lesson = PIECE_LESSONS[idx];
    setLessonIdx(idx);
    setLessonBoard(parseFen(lesson.fen).board);
    setLessonSelected(lesson.focusPos);
    setLessonLastMove(null);
  };

  const resetLesson = () => {
    setLessonBoard(parseFen(currentLesson.fen).board);
    setLessonSelected(currentLesson.focusPos);
    setLessonLastMove(null);
  };

  const lessonLegalMoves = useMemo(
    () => (lessonSelected ? getLegalMovesForPiece(lessonBoard, lessonSelected) : []),
    [lessonBoard, lessonSelected]
  );

  const handleLessonClick = (pos: Pos) => {
    const clickedPiece = lessonBoard[pos.row][pos.col];
    if (lessonSelected) {
      const matched = lessonLegalMoves.find((m) => samePos(m.to, pos));
      if (matched) {
        setLessonBoard(applyMove(lessonBoard, matched));
        setLessonLastMove(matched);
        setLessonSelected(matched.to);
        return;
      }
    }
    if (clickedPiece && clickedPiece.side === 'r') {
      setLessonSelected(pos);
    } else {
      setLessonSelected(null);
    }
  };

  // --- Mode 2: Middle-Game Tactics ---
  const [tacticIdx, setTacticIdx] = useState(0);
  const [solvedTacticIds, setSolvedTacticIds] = useState<string[]>(() =>
    loadSolvedIds(SOLVED_TACTICS_KEY)
  );
  const currentTactic = MIDDLEGAME_TACTICS[tacticIdx];
  const [tacticBoard, setTacticBoard] = useState<Board>(() => parseFen(currentTactic.fen).board);
  const [tacticStepIdx, setTacticStepIdx] = useState(0);
  const [tacticSelected, setTacticSelected] = useState<Pos | null>(null);
  const [tacticLastMove, setTacticLastMove] = useState<Move | null>(null);
  const [tacticHint, setTacticHint] = useState<Move | null>(null);
  const [tacticFeedback, setTacticFeedback] = useState<{
    type: 'info' | 'success' | 'error';
    text: string;
  }>({ type: 'info', text: currentTactic.summary });
  const [tacticCompleted, setTacticCompleted] = useState(false);
  const [tacticReplying, setTacticReplying] = useState(false);

  const selectTactic = (idx: number) => {
    const t = MIDDLEGAME_TACTICS[idx];
    setTacticIdx(idx);
    setTacticBoard(parseFen(t.fen).board);
    setTacticStepIdx(0);
    setTacticSelected(null);
    setTacticLastMove(null);
    setTacticHint(null);
    setTacticCompleted(false);
    setTacticReplying(false);
    setTacticFeedback({ type: 'info', text: t.summary });
  };

  const resetTactic = () => {
    selectTactic(tacticIdx);
  };

  const tacticLegalMoves = useMemo(
    () =>
      tacticSelected && !tacticCompleted && !tacticReplying
        ? getLegalMovesForPiece(tacticBoard, tacticSelected)
        : [],
    [tacticBoard, tacticSelected, tacticCompleted, tacticReplying]
  );

  const markTacticSolved = (id: string) => {
    setSolvedTacticIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      try {
        localStorage.setItem(SOLVED_TACTICS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  };

  const handleTacticClick = (pos: Pos) => {
    if (tacticCompleted || tacticReplying) return;
    const clickedPiece = tacticBoard[pos.row][pos.col];

    if (tacticSelected) {
      const matched = tacticLegalMoves.find((m) => samePos(m.to, pos));
      if (matched) {
        const expectedStep = currentTactic.solution[tacticStepIdx];
        const isExpected = expectedStep && sameMove(matched, expectedStep.playerMove);

        if (isExpected) {
          const nextBoard = applyMove(tacticBoard, matched);
          setTacticHint(null);
          setTacticSelected(null);
          setTacticLastMove(matched);

          if (expectedStep.replyMove) {
            setTacticBoard(nextBoard);
            setTacticReplying(true);
            setTacticFeedback({ type: 'info', text: expectedStep.comment });
            const reply = expectedStep.replyMove;
            window.setTimeout(() => {
              const afterReply = applyMove(nextBoard, reply);
              setTacticBoard(afterReply);
              setTacticLastMove(reply);
              setTacticStepIdx((s) => s + 1);
              setTacticReplying(false);
            }, 460);
          } else {
            setTacticBoard(nextBoard);
            setTacticCompleted(true);
            markTacticSolved(currentTactic.id);
            setTacticFeedback({
              type: 'success',
              text: expectedStep.comment,
            });
          }
        } else {
          setTacticFeedback({
            type: 'error',
            text: '这步无法达成战术目标，请重新思考或点击“查看提示”。',
          });
          setTacticSelected(null);
        }
        return;
      }
    }

    if (clickedPiece && clickedPiece.side === 'r') {
      setTacticSelected(pos);
    } else {
      setTacticSelected(null);
    }
  };

  // --- Mode 3: Puzzles ---
  const [puzzleIdx, setPuzzleIdx] = useState(0);
  const [solvedIds, setSolvedIds] = useState<string[]>(() => loadSolvedIds(SOLVED_STORAGE_KEY));
  const currentPuzzle = PUZZLES[puzzleIdx];
  const [puzzleBoard, setPuzzleBoard] = useState<Board>(() => parseFen(currentPuzzle.fen).board);
  const [puzzleStepIdx, setPuzzleStepIdx] = useState(0);
  const [puzzleSelected, setPuzzleSelected] = useState<Pos | null>(null);
  const [puzzleLastMove, setPuzzleLastMove] = useState<Move | null>(null);
  const [puzzleHint, setPuzzleHint] = useState<Move | null>(null);
  const [puzzleFeedback, setPuzzleFeedback] = useState<{
    type: 'info' | 'success' | 'error';
    text: string;
  }>({ type: 'info', text: currentPuzzle.description });
  const [puzzleCompleted, setPuzzleCompleted] = useState(false);

  const selectPuzzle = (idx: number) => {
    const p = PUZZLES[idx];
    setPuzzleIdx(idx);
    setPuzzleBoard(parseFen(p.fen).board);
    setPuzzleStepIdx(0);
    setPuzzleSelected(null);
    setPuzzleLastMove(null);
    setPuzzleHint(null);
    setPuzzleCompleted(false);
    setPuzzleFeedback({ type: 'info', text: p.description });
  };

  const resetPuzzle = () => {
    selectPuzzle(puzzleIdx);
  };

  const puzzleLegalMoves = useMemo(
    () => (puzzleSelected && !puzzleCompleted ? getLegalMovesForPiece(puzzleBoard, puzzleSelected) : []),
    [puzzleBoard, puzzleSelected, puzzleCompleted]
  );

  const markPuzzleSolved = (id: string) => {
    setSolvedIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      try {
        localStorage.setItem(SOLVED_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  };

  const handlePuzzleClick = (pos: Pos) => {
    if (puzzleCompleted) return;
    const clickedPiece = puzzleBoard[pos.row][pos.col];

    if (puzzleSelected) {
      const matched = puzzleLegalMoves.find((m) => samePos(m.to, pos));
      if (matched) {
        const expectedStep = currentPuzzle.solution[puzzleStepIdx];
        const nextBoard = applyMove(puzzleBoard, matched);
        const deliversImmediateMate = getGameStatus(nextBoard, 'b') === 'checkmate';
        const isExpected = expectedStep && sameMove(matched, expectedStep.playerMove);

        if (isExpected || (puzzleStepIdx === currentPuzzle.solution.length - 1 && deliversImmediateMate)) {
          setPuzzleHint(null);
          setPuzzleSelected(null);
          setPuzzleLastMove(matched);

          if (expectedStep?.replyMove && !deliversImmediateMate) {
            setPuzzleBoard(nextBoard);
            setPuzzleFeedback({ type: 'info', text: expectedStep.comment });
            const reply = expectedStep.replyMove;
            window.setTimeout(() => {
              const afterReply = applyMove(nextBoard, reply);
              setPuzzleBoard(afterReply);
              setPuzzleLastMove(reply);
              setPuzzleStepIdx((s) => s + 1);
            }, 420);
          } else {
            setPuzzleBoard(nextBoard);
            setPuzzleCompleted(true);
            markPuzzleSolved(currentPuzzle.id);
            setPuzzleFeedback({
              type: 'success',
              text: expectedStep?.comment ?? '走法正确，已完成绝杀。',
            });
          }
        } else {
          setPuzzleFeedback({
            type: 'error',
            text: '这步无法形成必杀，请重新思考或点击“查看提示”。',
          });
          setPuzzleSelected(null);
        }
        return;
      }
    }

    if (clickedPiece && clickedPiece.side === 'r') {
      setPuzzleSelected(pos);
    } else {
      setPuzzleSelected(null);
    }
  };

  // --- Mode 3: Openings ---
  const [openingIdx, setOpeningIdx] = useState(0);
  const [openingPly, setOpeningPly] = useState(0);
  const currentOpening = OPENING_LESSONS[openingIdx];

  const openingSnapshots = useMemo(() => {
    const startBoard = parseFen(INITIAL_FEN).board;
    const boards: Board[] = [startBoard];
    const notations: string[] = [];
    let b = startBoard;
    for (const step of currentOpening.steps) {
      notations.push(formatMoveChinese(b, step.move));
      b = applyMove(b, step.move);
      boards.push(b);
    }
    return { boards, notations };
  }, [currentOpening]);

  const openingBoard = openingSnapshots.boards[openingPly];
  const openingLastMove = openingPly > 0 ? currentOpening.steps[openingPly - 1].move : null;

  // --- Mode 4: Practice vs AI ---
  const [playerSide, setPlayerSide] = useState<Side>('r');
  const [difficulty, setDifficulty] = useState<Difficulty>('intermediate');
  const [showLegalInPlay, setShowLegalInPlay] = useState(true);
  const [playBoard, setPlayBoard] = useState<Board>(() => parseFen(INITIAL_FEN).board);
  const [playTurn, setPlayTurn] = useState<Side>('r');
  const [playSelected, setPlaySelected] = useState<Pos | null>(null);
  const [playHistory, setPlayHistory] = useState<HistoryEntry[]>([]);
  const [playHint, setPlayHint] = useState<Move | null>(null);
  const [aiThinking, setAiThinking] = useState(false);

  const playStatus = useMemo(() => getGameStatus(playBoard, playTurn), [playBoard, playTurn]);
  const isPlayOver = playStatus === 'checkmate' || playStatus === 'stalemate';

  const restartPlay = (newSide: Side = playerSide) => {
    setPlayerSide(newSide);
    setPlayBoard(parseFen(INITIAL_FEN).board);
    setPlayTurn('r');
    setPlaySelected(null);
    setPlayHistory([]);
    setPlayHint(null);
    setAiThinking(false);
  };

  useEffect(() => {
    if (activeTab !== 'play') return;
    if (isPlayOver || playTurn === playerSide) return;

    setAiThinking(true);
    const timer = window.setTimeout(() => {
      const { move } = chooseBestMove(playBoard, playTurn, difficulty);
      if (move) {
        const notation = formatMoveChinese(playBoard, move);
        const nextBoard = applyMove(playBoard, move);
        setPlayHistory((prev) => [
          ...prev,
          { boardBefore: playBoard, boardAfter: nextBoard, move, notation, side: playTurn },
        ]);
        setPlayBoard(nextBoard);
        setPlayTurn(oppositeSide(playTurn));
        setPlayHint(null);
      }
      setAiThinking(false);
    }, 260);

    return () => window.clearTimeout(timer);
  }, [activeTab, playBoard, playTurn, playerSide, difficulty, isPlayOver]);

  const playLegalMoves = useMemo(
    () =>
      playSelected && !isPlayOver && playTurn === playerSide
        ? getLegalMovesForPiece(playBoard, playSelected)
        : [],
    [playBoard, playSelected, isPlayOver, playTurn, playerSide]
  );

  const handlePlayClick = (pos: Pos) => {
    if (isPlayOver || aiThinking || playTurn !== playerSide) return;
    const clickedPiece = playBoard[pos.row][pos.col];

    if (playSelected) {
      const matched = playLegalMoves.find((m) => samePos(m.to, pos));
      if (matched) {
        const notation = formatMoveChinese(playBoard, matched);
        const nextBoard = applyMove(playBoard, matched);
        setPlayHistory((prev) => [
          ...prev,
          { boardBefore: playBoard, boardAfter: nextBoard, move: matched, notation, side: playTurn },
        ]);
        setPlayBoard(nextBoard);
        setPlayTurn(oppositeSide(playTurn));
        setPlaySelected(null);
        setPlayHint(null);
        return;
      }
    }

    if (clickedPiece && clickedPiece.side === playerSide) {
      setPlaySelected(pos);
    } else {
      setPlaySelected(null);
    }
  };

  const handleUndoPlay = () => {
    if (aiThinking || playHistory.length === 0) return;
    // Undo back to the player's previous turn
    let targetLen = playHistory.length - 1;
    while (targetLen > 0 && playHistory[targetLen].side !== playerSide) {
      targetLen -= 1;
    }
    const nextHistory = playHistory.slice(0, targetLen);
    const prevBoard =
      nextHistory.length > 0
        ? nextHistory[nextHistory.length - 1].boardAfter
        : parseFen(INITIAL_FEN).board;
    setPlayHistory(nextHistory);
    setPlayBoard(prevBoard);
    setPlayTurn(playerSide);
    setPlaySelected(null);
    setPlayHint(null);
  };

  const handlePlayHint = () => {
    if (isPlayOver || aiThinking || playTurn !== playerSide) return;
    const { move } = chooseBestMove(playBoard, playerSide, 'intermediate');
    if (move) {
      setPlayHint(move);
      setPlaySelected(move.from);
    }
  };

  // --- Derived board props for active tab ---
  const boardProps = (() => {
    if (activeTab === 'rules') {
      return {
        board: lessonBoard,
        selectedPos: lessonSelected,
        legalMoves: lessonLegalMoves,
        lastMove: lessonLastMove,
        hintMove: null,
        checkKingPos: isInCheck(lessonBoard, 'b') ? findKing(lessonBoard, 'b') : null,
        flipped: false,
        showLegalMoves: true,
        interactive: true,
        onSquareClick: handleLessonClick,
      };
    }
    if (activeTab === 'middlegame') {
      return {
        board: tacticBoard,
        selectedPos: tacticSelected,
        legalMoves: tacticLegalMoves,
        lastMove: tacticLastMove,
        hintMove: tacticHint,
        checkKingPos: isInCheck(tacticBoard, 'b') ? findKing(tacticBoard, 'b') : null,
        flipped: false,
        showLegalMoves: true,
        interactive: !tacticCompleted && !tacticReplying,
        onSquareClick: handleTacticClick,
      };
    }
    if (activeTab === 'puzzles') {
      return {
        board: puzzleBoard,
        selectedPos: puzzleSelected,
        legalMoves: puzzleLegalMoves,
        lastMove: puzzleLastMove,
        hintMove: puzzleHint,
        checkKingPos: isInCheck(puzzleBoard, 'b') ? findKing(puzzleBoard, 'b') : null,
        flipped: false,
        showLegalMoves: true,
        interactive: !puzzleCompleted,
        onSquareClick: handlePuzzleClick,
      };
    }
    if (activeTab === 'openings') {
      return {
        board: openingBoard,
        selectedPos: null,
        legalMoves: [],
        lastMove: openingLastMove,
        hintMove: null,
        checkKingPos: null,
        flipped: false,
        showLegalMoves: false,
        interactive: false,
        onSquareClick: undefined,
      };
    }
    const lastPlayMove = playHistory.length > 0 ? playHistory[playHistory.length - 1].move : null;
    return {
      board: playBoard,
      selectedPos: playSelected,
      legalMoves: playLegalMoves,
      lastMove: lastPlayMove,
      hintMove: playHint,
      checkKingPos: isInCheck(playBoard, playTurn) ? findKing(playBoard, playTurn) : null,
      flipped: playerSide === 'b',
      showLegalMoves: showLegalInPlay,
      interactive: !isPlayOver && !aiThinking && playTurn === playerSide,
      onSquareClick: handlePlayClick,
    };
  })();

  // Group play history into full-turn pairs for display
  const historyPairs = useMemo(() => {
    const rows: { round: number; red?: string; black?: string }[] = [];
    for (let i = 0; i < playHistory.length; i += 2) {
      rows.push({
        round: i / 2 + 1,
        red: playHistory[i]?.notation,
        black: playHistory[i + 1]?.notation,
      });
    }
    return rows;
  }, [playHistory]);

  return (
    <div className="app-root">
      <header className="app-header">
        <div className="header-inner">
          <div className="brand">
            <div className="brand-seal">象</div>
            <div>
              <h1 className="brand-title">象棋学堂</h1>
              <p className="brand-sub">规则演示 · 常见开局 · 中局战术 · 杀法练习 · 人机对练</p>
            </div>
          </div>

          <nav className="nav-tabs" aria-label="学习模块">
            <button
              className={`nav-tab ${activeTab === 'rules' ? 'active' : ''}`}
              onClick={() => setActiveTab('rules')}
            >
              <BookOpen size={16} />
              棋子与规则
            </button>
            <button
              className={`nav-tab ${activeTab === 'openings' ? 'active' : ''}`}
              onClick={() => setActiveTab('openings')}
            >
              <Swords size={16} />
              常见开局
            </button>
            <button
              className={`nav-tab ${activeTab === 'middlegame' ? 'active' : ''}`}
              onClick={() => setActiveTab('middlegame')}
            >
              <Crosshair size={16} />
              中局战术
            </button>
            <button
              className={`nav-tab ${activeTab === 'puzzles' ? 'active' : ''}`}
              onClick={() => setActiveTab('puzzles')}
            >
              <GraduationCap size={16} />
              杀法练习
            </button>
            <button
              className={`nav-tab ${activeTab === 'play' ? 'active' : ''}`}
              onClick={() => setActiveTab('play')}
            >
              <Cpu size={16} />
              人机对练
            </button>
          </nav>
        </div>
      </header>

      <main className="main-layout">
        <section className="board-column">
          <XiangqiBoard {...boardProps} />

          <div className="board-status-bar">
            {activeTab === 'rules' && (
              <>
                <span className="status-pill red">当前演示：{currentLesson.name}</span>
                <span>绿色圆点表示合法落点</span>
              </>
            )}

            {activeTab === 'middlegame' && (
              <>
                <span className={`status-pill ${tacticCompleted ? 'success' : 'red'}`}>
                  {tacticCompleted ? '战术达成' : currentTactic.goal}
                </span>
                <span>
                  已完成 {solvedTacticIds.length} / {MIDDLEGAME_TACTICS.length} 题
                </span>
              </>
            )}

            {activeTab === 'puzzles' && (
              <>
                <span className={`status-pill ${puzzleCompleted ? 'success' : 'red'}`}>
                  {puzzleCompleted ? '已完成绝杀' : currentPuzzle.goal}
                </span>
                <span>
                  已完成 {solvedIds.length} / {PUZZLES.length} 题
                </span>
              </>
            )}

            {activeTab === 'openings' && (
              <>
                <span className="status-pill red">{currentOpening.name}</span>
                <span>
                  第 {openingPly} / {currentOpening.steps.length} 步
                </span>
              </>
            )}

            {activeTab === 'play' && (
              <>
                {isPlayOver ? (
                  <span className="status-pill success">
                    {playTurn === playerSide ? '对局结束：电脑获胜' : '对局结束：你获胜'}
                    （{playStatus === 'checkmate' ? '将死' : '困毙'}）
                  </span>
                ) : aiThinking ? (
                  <span className="status-pill warning">电脑思考中…</span>
                ) : (
                  <span className={`status-pill ${playTurn === 'r' ? 'red' : 'black'}`}>
                    {playTurn === 'r' ? '红方走棋' : '黑方走棋'}
                    {playStatus === 'check' ? ' · 将军' : ''}
                  </span>
                )}
                <span>已走 {playHistory.length} 步</span>
              </>
            )}
          </div>
        </section>

        <aside className="panel-column">
          {activeTab === 'rules' && (
            <>
              <div className="card">
                <h2 className="card-title">选择棋子</h2>
                <div className="chip-grid">
                  {PIECE_LESSONS.map((lesson, idx) => (
                    <button
                      key={lesson.id}
                      className={`chip-btn ${idx === lessonIdx ? 'active' : ''}`}
                      onClick={() => selectLesson(idx)}
                    >
                      <span>{lesson.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="card">
                <h2 className="card-title">
                  <span>{currentLesson.name}</span>
                  <span className="badge">交互演示</span>
                </h2>
                <p className="card-desc">{currentLesson.summary}</p>
                <ul className="rule-list">
                  {currentLesson.rules.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
                <div className="callout">{currentLesson.tip}</div>
                <div className="btn-row">
                  <button className="btn" onClick={resetLesson}>
                    <RotateCcw size={15} />
                    重置盘面
                  </button>
                </div>
              </div>
            </>
          )}

          {activeTab === 'middlegame' && (
            <>
              <div className="card">
                <h2 className="card-title">
                  <span>{currentTactic.title}</span>
                  <span className="badge">
                    {currentTactic.level} · {currentTactic.category}
                  </span>
                </h2>
                <div
                  className={`callout ${
                    tacticFeedback.type === 'success'
                      ? 'success'
                      : tacticFeedback.type === 'error'
                        ? 'error'
                        : ''
                  }`}
                >
                  {tacticFeedback.text}
                </div>
                <div className="btn-row">
                  <button
                    className="btn"
                    disabled={tacticCompleted || tacticReplying}
                    onClick={() => {
                      const step = currentTactic.solution[tacticStepIdx];
                      if (step) {
                        setTacticHint(step.playerMove);
                        setTacticSelected(step.playerMove.from);
                        setTacticFeedback({ type: 'info', text: `提示：${currentTactic.hint}` });
                      }
                    }}
                  >
                    <Lightbulb size={15} />
                    查看提示
                  </button>
                  <button className="btn" onClick={resetTactic}>
                    <RotateCcw size={15} />
                    重置本题
                  </button>
                  {tacticIdx < MIDDLEGAME_TACTICS.length - 1 && (
                    <button
                      className="btn primary"
                      onClick={() => selectTactic(tacticIdx + 1)}
                    >
                      下一题
                      <ChevronRight size={15} />
                    </button>
                  )}
                </div>
              </div>

              <div className="card">
                <h2 className="card-title">中局战术列表</h2>
                <div className="puzzle-list">
                  {MIDDLEGAME_TACTICS.map((t, idx) => {
                    const done = solvedTacticIds.includes(t.id);
                    return (
                      <button
                        key={t.id}
                        className={`puzzle-item ${idx === tacticIdx ? 'active' : ''}`}
                        onClick={() => selectTactic(idx)}
                      >
                        <div>
                          <strong>
                            {idx + 1}. {t.title}
                          </strong>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                            {t.goal} · {t.category}
                          </div>
                        </div>
                        <div className="puzzle-meta">
                          <span className="badge">{t.level}</span>
                          {done && (
                            <span className="badge done">
                              <CheckCircle2 size={13} style={{ verticalAlign: '-2px' }} /> 已通过
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {activeTab === 'puzzles' && (
            <>
              <div className="card">
                <h2 className="card-title">
                  <span>{currentPuzzle.title}</span>
                  <span className="badge">{currentPuzzle.level} · {currentPuzzle.pattern}</span>
                </h2>
                <div
                  className={`callout ${
                    puzzleFeedback.type === 'success'
                      ? 'success'
                      : puzzleFeedback.type === 'error'
                        ? 'error'
                        : ''
                  }`}
                >
                  {puzzleFeedback.text}
                </div>
                <div className="btn-row">
                  <button
                    className="btn"
                    disabled={puzzleCompleted}
                    onClick={() => {
                      const step = currentPuzzle.solution[puzzleStepIdx];
                      if (step) {
                        setPuzzleHint(step.playerMove);
                        setPuzzleSelected(step.playerMove.from);
                        setPuzzleFeedback({ type: 'info', text: `提示：${currentPuzzle.hint}` });
                      }
                    }}
                  >
                    <Lightbulb size={15} />
                    查看提示
                  </button>
                  <button className="btn" onClick={resetPuzzle}>
                    <RotateCcw size={15} />
                    重置本题
                  </button>
                  {puzzleIdx < PUZZLES.length - 1 && (
                    <button
                      className="btn primary"
                      onClick={() => selectPuzzle(puzzleIdx + 1)}
                    >
                      下一题
                      <ChevronRight size={15} />
                    </button>
                  )}
                </div>
              </div>

              <div className="card">
                <h2 className="card-title">题库列表</h2>
                <div className="puzzle-list">
                  {PUZZLES.map((p, idx) => {
                    const done = solvedIds.includes(p.id);
                    return (
                      <button
                        key={p.id}
                        className={`puzzle-item ${idx === puzzleIdx ? 'active' : ''}`}
                        onClick={() => selectPuzzle(idx)}
                      >
                        <div>
                          <strong>
                            {idx + 1}. {p.title}
                          </strong>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                            {p.goal} · {p.pattern}
                          </div>
                        </div>
                        <div className="puzzle-meta">
                          <span className="badge">{p.level}</span>
                          {done && (
                            <span className="badge done">
                              <CheckCircle2 size={13} style={{ verticalAlign: '-2px' }} /> 已通过
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {activeTab === 'openings' && (
            <>
              <div className="card">
                <h2 className="card-title">选择开局</h2>
                <div className="puzzle-list">
                  {OPENING_LESSONS.map((op, idx) => (
                    <button
                      key={op.id}
                      className={`puzzle-item ${idx === openingIdx ? 'active' : ''}`}
                      onClick={() => {
                        setOpeningIdx(idx);
                        setOpeningPly(0);
                      }}
                    >
                      <div>
                        <strong>{op.name}</strong>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{op.style}</div>
                      </div>
                      <span className="badge">{op.steps.length} 步</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="card">
                <h2 className="card-title">{currentOpening.name}</h2>
                <p className="card-desc">{currentOpening.summary}</p>

                <div className="callout">
                  {openingPly === 0
                    ? '初始开局盘面。点击“下一步”逐步查看双方意图。'
                    : `第 ${openingPly} 步（${openingSnapshots.notations[openingPly - 1]}）：${
                        currentOpening.steps[openingPly - 1].comment
                      }`}
                </div>

                <div className="btn-row">
                  <button
                    className="btn"
                    disabled={openingPly === 0}
                    onClick={() => setOpeningPly(0)}
                  >
                    <RotateCcw size={15} />
                    回到开局
                  </button>
                  <button
                    className="btn"
                    disabled={openingPly === 0}
                    onClick={() => setOpeningPly((p) => Math.max(0, p - 1))}
                  >
                    <ChevronLeft size={15} />
                    上一步
                  </button>
                  <button
                    className="btn primary"
                    disabled={openingPly === currentOpening.steps.length}
                    onClick={() =>
                      setOpeningPly((p) => Math.min(currentOpening.steps.length, p + 1))
                    }
                  >
                    下一步
                    <ChevronRight size={15} />
                  </button>
                </div>

                <div className="move-list">
                  {openingSnapshots.notations.map((notation, idx) => (
                    <button
                      key={idx}
                      className={`move-chip ${openingPly === idx + 1 ? 'active' : ''}`}
                      onClick={() => setOpeningPly(idx + 1)}
                    >
                      {idx + 1}. {notation}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {activeTab === 'play' && (
            <>
              <div className="card">
                <h2 className="card-title">对局设置</h2>
                <div className="control-grid">
                  <label className="field">
                    执子方
                    <select
                      className="select"
                      value={playerSide}
                      onChange={(e) => restartPlay(e.target.value as Side)}
                    >
                      <option value="r">执红（先手）</option>
                      <option value="b">执黑（后手）</option>
                    </select>
                  </label>

                  <label className="field">
                    电脑水平
                    <select
                      className="select"
                      value={difficulty}
                      onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                    >
                      <option value="beginner">入门</option>
                      <option value="intermediate">初级</option>
                      <option value="advanced">中级</option>
                    </select>
                  </label>
                </div>

                <label className="toggle-row">
                  <input
                    type="checkbox"
                    checked={showLegalInPlay}
                    onChange={(e) => setShowLegalInPlay(e.target.checked)}
                  />
                  显示合法落点
                </label>

                <div className="btn-row">
                  <button
                    className="btn"
                    disabled={aiThinking || isPlayOver || playTurn !== playerSide}
                    onClick={handlePlayHint}
                  >
                    <Lightbulb size={15} />
                    走法建议
                  </button>
                  <button
                    className="btn"
                    disabled={aiThinking || playHistory.length === 0}
                    onClick={handleUndoPlay}
                  >
                    <Undo2 size={15} />
                    悔棋
                  </button>
                  <button className="btn primary" onClick={() => restartPlay(playerSide)}>
                    <RotateCcw size={15} />
                    重新开始
                  </button>
                </div>
              </div>

              <div className="card">
                <h2 className="card-title">棋谱记录</h2>
                <div className="history-box">
                  {historyPairs.length === 0 ? (
                    <p className="history-empty">还没有走棋。点击棋盘上的己方棋子开始对局。</p>
                  ) : (
                    historyPairs.map((row) => (
                      <div key={row.round} className="history-row">
                        <span style={{ color: 'var(--text-muted)' }}>{row.round}.</span>
                        <span>{row.red ?? ''}</span>
                        <span>{row.black ?? ''}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </aside>
      </main>
    </div>
  );
};
